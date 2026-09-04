import { useState } from 'react';
import { staffService } from '@/services/staffService';
import { INITIAL_STAFF_FORM_DATA, INITIAL_STAFF_FILES } from '../constants/staffConstants';
import { validateStaffStep, sanitizeStaffInput } from '../utils/staffUtils';

export function useAddStaffForm() {
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState(INITIAL_STAFF_FORM_DATA);
    const [files, setFiles] = useState(INITIAL_STAFF_FILES);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toastConfig, setToastConfig] = useState(null);

    const handleNext = () => {
        const error = validateStaffStep(currentStep, formData);
        if (error) {
            setToastConfig({ message: error, type: 'error' });
            return;
        }
        if (currentStep < 5) setCurrentStep(c => c + 1);
    };

    const handleBack = () => {
        if (currentStep > 1) setCurrentStep(c => c - 1);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        
        setFormData(prev => ({
            ...prev,
            ...sanitizeStaffInput(name, value, type, checked, prev)
        }));
    };

    const handleFileChange = (key, file) => {
        setFiles(prev => ({ ...prev, [key]: file }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.aadharNumber || !formData.panNumber) {
            setToastConfig({ message: "Identity document numbers are required.", type: 'error' });
            return;
        }

        setIsSubmitting(true);
        try {
            const profilePhotoUrl = await staffService.uploadDocument(files.profile, 'profiles');
            const aadharFrontUrl = await staffService.uploadDocument(files.aadharFront, 'aadhar_front');
            const aadharBackUrl = await staffService.uploadDocument(files.aadharBack, 'aadhar_back');
            const panUrl = await staffService.uploadDocument(files.pan, 'pan');
            const policeVerificationUrl = await staffService.uploadDocument(files.police, 'police');

            const payload = {
                formData: {
                    ...formData,
                    full_name: formData.staffName,
                    staffRole: formData.staffRole,
                    employmentType: formData.employmentType,
                    assignedHostel: formData.assignedHostel,
                    monthlySalary: formData.monthlySalary,
                    mobile: formData.contactNumber,
                    profilePhotoUrl,
                    aadharFrontUrl,
                    aadharBackUrl,
                    panUrl,
                    policeVerificationUrl
                }
            };

            const resData = await staffService.registerStaff(payload);

            setToastConfig({
                message: resData.temporary_password
                    ? `Success! Staff ID: ${resData.local_staff_id}. Password: ${resData.temporary_password}`
                    : `Success! Staff ID assigned: ${resData.local_staff_id || 'Pending'}`,
                type: 'success'
            });

            setTimeout(() => {
                window.location.reload();
            }, 3000);

        } catch (error) {
            console.error("Submission Error:", error);
            let errorMessage = error.message || "Failed to register staff. Please try again.";

            if (errorMessage.includes("CONSTRAINT VIOLATION")) {
                errorMessage = "Duplicacy Error: This Staff / Mobile number is already assigned to another Hostel as Active. They must be removed from there first before re-hiring.";
            }

            setToastConfig({ message: errorMessage, type: 'error' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        currentStep,
        formData,
        setFormData,
        files,
        isSubmitting,
        toastConfig,
        setToastConfig,
        handleNext,
        handleBack,
        handleChange,
        handleFileChange,
        handleSubmit
    };
}
