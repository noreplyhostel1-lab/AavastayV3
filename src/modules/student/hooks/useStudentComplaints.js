import { useState, useEffect, useCallback, useMemo } from 'react';
import { complaintsService } from '@/services/complaintsService';
import { useOutletContext } from 'react-router-dom';
import { Wrench, Droplet, Settings, Wifi, Box } from 'lucide-react';

/**
 * Student Complaints Hook
 * Uses direct table access via RLS (no RPC needed for reads)
 */

export function useStudentComplaints() {
  const { tenantData, isAssigned, activeStay } = useOutletContext();
  const tenantId = tenantData?.id;

  // State
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI State
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [selectedCategory, setSelectedCategory] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const ITEMS_PER_PAGE = 10;
  const CATEGORIES = [
    { id: 'electrical', label: 'Electrical', color: 'text-amber-500', bg: 'bg-amber-50', icon: Settings },
    { id: 'plumbing', label: 'Plumbing', color: 'text-blue-500', bg: 'bg-blue-50', icon: Droplet },
    { id: 'cleaning', label: 'Cleaning', color: 'text-emerald-500', bg: 'bg-emerald-50', icon: Box },
    { id: 'internet', label: 'Internet', color: 'text-indigo-500', bg: 'bg-indigo-50', icon: Wifi },
    { id: 'other', label: 'Other', color: 'text-slate-500', bg: 'bg-slate-50', icon: Wrench },
  ];

  // Fetch
  const fetchComplaints = useCallback(async (forceRefresh = false) => {
    if (!tenantId) return;
    
    try {
      setIsLoading(true);
      setError(null);

      const [data, statsData] = await Promise.all([
        complaintsService.getStudentComplaints(tenantId, forceRefresh),
        complaintsService.getStudentStats(tenantId, forceRefresh),
      ]);

      setComplaints(data);
      setStats(statsData);
    } catch (err) {
      setError(err.message);
      setToast({ message: err.message, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [tenantId]);

  // Realtime
  useEffect(() => {
    if (!tenantId) return;
    
    fetchComplaints();
    const channel = complaintsService.subscribeToComplaints(
      () => fetchComplaints(true),
      'student',
      tenantId
    );

    return () => complaintsService.unsubscribe(channel);
  }, [tenantId, fetchComplaints]);

  // Filtering (client-side)
  const filteredComplaints = useMemo(() => {
    let filtered = complaints;
    if (activeTab !== 'All') {
      filtered = filtered.filter(c => c.status === activeTab);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(c => 
        c.title?.toLowerCase().includes(q) ||
        c.complaint_uid?.toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [complaints, activeTab, searchQuery]);

  // Pagination
  const pagination = useMemo(() => ({
    currentPage,
    totalPages: Math.ceil(filteredComplaints.length / ITEMS_PER_PAGE),
    totalItems: filteredComplaints.length,
    itemsPerPage: ITEMS_PER_PAGE,
  }), [currentPage, filteredComplaints.length]);

  const paginatedComplaints = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredComplaints.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredComplaints, currentPage]);

  // Reset page on filter change
  useEffect(() => setCurrentPage(1), [activeTab, searchQuery]);

  // Photo upload helper
  const convertToWebp = useCallback((file) => {
    return new Promise((resolve, reject) => {
      if (file.size > 20 * 1024 * 1024) return reject(new Error('File size cannot exceed 20MB'));
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          canvas.toBlob((blob) => {
            if (blob) {
              const newFile = new File([blob], file.name.replace(/\.[^/.]+$/, '') + '.webp', { type: 'image/webp' });
              resolve(newFile);
            } else reject(new Error('WebP conversion failed'));
          }, 'image/webp', 0.85);
        };
        img.onerror = () => reject(new Error('Invalid image file'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }, []);

  // Actions
  const handlePhotoChange = useCallback((e) => {
    const file = e.target.files[0];
    if (file) setPhoto(file);
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    if (!isAssigned) {
      setToast({ message: 'You must have an active room assignment to raise a complaint.', type: 'error' });
      return false;
    }
    if (!selectedCategory || !title.trim() || !description.trim()) {
      setToast({ message: 'Please select a category and fill out title and description.', type: 'error' });
      return false;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let photoUrl = null;
      if (photo) {
        const webpFile = await convertToWebp(photo);
        const filePath = `${activeStay.hostel_id}/${tenantId}/${Date.now()}.webp`;
        await complaintsService.uploadPhoto(webpFile, filePath);
        photoUrl = filePath;
      }

      await complaintsService.submitComplaint({
        p_category: selectedCategory,
        p_title: title.trim(),
        p_description: description.trim(),
        p_location_details: location.trim() || null,
        p_photo_url: photoUrl,
      });

      setToast({ message: 'Complaint raised successfully!', type: 'success' });
      setIsModalOpen(false);
      
      // Reset form
      setSelectedCategory('');
      setTitle('');
      setLocation('');
      setDescription('');
      setPhoto(null);
      
      return true;
    } catch (err) {
      setError(err.message);
      setToast({ message: err.message, type: 'error' });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [activeStay, tenantId, selectedCategory, title, description, location, photo, convertToWebp]);

  const refresh = useCallback(() => fetchComplaints(true), [fetchComplaints]);

  return {
    // Data
    complaints,
    filteredComplaints,
    paginatedComplaints,
    stats,
    pagination,
    CATEGORIES,
    
    // UI State
    isLoading,
    error,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    isModalOpen,
    setIsModalOpen,
    
    // Form
    selectedCategory,
    setSelectedCategory,
    title,
    setTitle,
    location,
    setLocation,
    description,
    setDescription,
    photo,
    setPhoto,
    isSubmitting,
    handlePhotoChange,
    handleSubmit,
    convertToWebp,
    
    // Toast
    toast,
    setToast,
    
    // Utils
    refresh,
    fetchComplaints,
  };
}