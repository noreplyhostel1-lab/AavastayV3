import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User, Briefcase, MapPin, Building2, UploadCloud, ChevronRight, ChevronLeft, CheckCircle2,
    Calendar, Phone, Mail, FileText, IndianRupee, ShieldCheck, Loader2, X
} from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import { STAFF_ONBOARDING_STEPS } from '../constants/staffConstants';
import { useAddStaffForm } from '../hooks/useAddStaffForm';

export default function AddStaff() {
    const { userName, logout, hostels } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const {
        currentStep,
        formData,
        files,
        isSubmitting,
        toastConfig,
        setToastConfig,
        handleNext,
        handleBack,
        handleChange,
        handleFileChange,
        handleSubmit
    } = useAddStaffForm();

    const stepIcons = {
        User: <User size={20} />,
        Briefcase: <Briefcase size={20} />,
        MapPin: <MapPin size={20} />,
        IndianRupee: <IndianRupee size={20} />,
        FileText: <FileText size={20} />
    };

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden relative">
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar userName={userName || 'Admin'} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden space-y-6">
                    <div className="mb-2">
                        <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Onboard New Staff</h1>
                        <p className="text-slate-500 mt-1 font-medium">Add a new team member to your hostel management ecosystem.</p>
                    </div>

                    {/* Top Stepper Indicator */}
                    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4 sm:p-6 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                        <div className="flex items-center min-w-max md:min-w-full md:justify-between px-2">
                            {STAFF_ONBOARDING_STEPS.map((step, idx) => (
                                <React.Fragment key={step.id}>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors duration-500 border-2 ${currentStep > step.id ? 'bg-orange-500 border-orange-500 text-white' :
                                            currentStep === step.id ? 'bg-orange-50 border-orange-500 text-orange-600 shadow-inner' :
                                                'bg-slate-50 border-slate-100 text-slate-300'
                                            }`}>
                                            {currentStep > step.id ? <CheckCircle2 size={24} /> : stepIcons[step.iconName]}
                                        </div>
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest ${currentStep === step.id ? 'text-orange-600' : 'text-slate-400'}`}>Step {step.id}</p>
                                            <p className={`text-sm font-bold ${currentStep === step.id ? 'text-slate-900' : 'text-slate-500'}`}>{step.title}</p>
                                        </div>
                                    </div>
                                    {idx !== STAFF_ONBOARDING_STEPS.length - 1 && (
                                        <div className={`w-12 sm:w-16 md:flex-1 h-1 mx-2 sm:mx-4 rounded-full transition-colors duration-500 ${currentStep > step.id ? 'bg-orange-500' : 'bg-slate-100'}`} />
                                    )}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>

                    {/* Form Container */}
                    <form onSubmit={handleSubmit} className="bg-white rounded-[2rem] p-6 sm:p-10 shadow-sm border border-slate-200 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-50 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3 opacity-50" />

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentStep}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.3 }}
                            >
                                {/* STEP 1: Personal Info */}
                                {currentStep === 1 && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 mb-8">
                                            <span className="w-1.5 h-6 bg-orange-500 rounded-full"></span>
                                            <h3 className="text-xl font-bold text-slate-800">Basic Details</h3>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <InputGroup label="Full Name" name="staffName" value={formData.staffName} onChange={handleChange} icon={<User />} placeholder="John Doe" />
                                            <InputGroup label="Father's Name" name="fatherName" value={formData.fatherName} onChange={handleChange} placeholder="Richard Doe" />
                                            <InputGroup label="Mobile Number" name="contactNumber" value={formData.contactNumber} onChange={handleChange} icon={<Phone />} placeholder="9876543210" />
                                            <InputGroup label="Email Address" type="email" name="email" value={formData.email} onChange={handleChange} icon={<Mail />} placeholder="john@example.com" />
                                            <InputGroup
                                                label="Date of Birth (Must be 18+)"
                                                type="date"
                                                name="dateOfBirth"
                                                value={formData.dateOfBirth}
                                                onChange={handleChange}
                                                icon={<Calendar />}
                                                max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                                            />

                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Gender</label>
                                                <select name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-orange-500 outline-none">
                                                    <option value="">Select Gender</option>
                                                    <option value="Male">Male</option>
                                                    <option value="Female">Female</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Blood Group</label>
                                                <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-orange-500 outline-none">
                                                    <option value="">Select Blood Group</option>
                                                    <option value="A+">A+</option><option value="A-">A-</option>
                                                    <option value="B+">B+</option><option value="B-">B-</option>
                                                    <option value="O+">O+</option><option value="O-">O-</option>
                                                    <option value="AB+">AB+</option><option value="AB-">AB-</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Marital Status</label>
                                                <select name="maritalStatus" value={formData.maritalStatus} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-orange-500 outline-none">
                                                    <option value="">Select Status</option>
                                                    <option value="Single">Single</option>
                                                    <option value="Married">Married</option>
                                                </select>
                                            </div>
                                            <div className="md:col-span-2">
                                                <InputGroup label="Medical Conditions / Allergies (Optional)" name="medicalConditions" value={formData.medicalConditions} onChange={handleChange} isTextarea placeholder="List any chronic illness, allergies, or necessary medical info..." />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* STEP 2: Employment */}
                                {currentStep === 2 && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 mb-8">
                                            <span className="w-1.5 h-6 bg-orange-500 rounded-full"></span>
                                            <h3 className="text-xl font-bold text-slate-800">Employment Details</h3>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2 col-span-1 md:col-span-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Assigned Hostel</label>
                                                <select name="assignedHostel" value={formData.assignedHostel} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-slate-900 font-bold focus:border-orange-500 outline-none cursor-pointer">
                                                    <option value="">Select Working Location</option>
                                                    {hostels?.map(h => (
                                                        <option key={h.id} value={h.id}>{h.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Staff Role</label>
                                                <select name="staffRole" value={formData.staffRole} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-orange-500 outline-none">
                                                    <option value="">Select Role</option>
                                                    <option value="Warden">Warden</option>
                                                    <option value="Security">Security Guard</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Employment Type</label>
                                                <select name="employmentType" value={formData.employmentType} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-orange-500 outline-none">
                                                    <option value="">Select Type</option>
                                                    <option value="Full-Time">Full-Time</option>
                                                    <option value="Part-Time">Part-Time</option>
                                                    <option value="Contract">Contract</option>
                                                </select>
                                            </div>

                                            <InputGroup label="Date of Joining" type="date" name="dateOfJoining" value={formData.dateOfJoining} onChange={handleChange} icon={<Calendar />} />
                                        </div>
                                    </div>
                                )}

                                {/* STEP 3: Address & EC */}
                                {currentStep === 3 && (
                                    <div className="space-y-8">
                                        <div>
                                            <div className="flex items-center gap-3 mb-6">
                                                <span className="w-1.5 h-6 bg-orange-500 rounded-full"></span>
                                                <h3 className="text-xl font-bold text-slate-800">Address Information</h3>
                                            </div>
                                            <div className="space-y-4">
                                                <InputGroup label="Current Living Address" name="address" value={formData.address} onChange={handleChange} isTextarea />
                                                <label className="flex items-center gap-2 cursor-pointer font-bold text-sm text-slate-600 w-max">
                                                    <input type="checkbox" name="sameAsCurrent" checked={formData.sameAsCurrent} onChange={handleChange} className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 accent-orange-600" />
                                                    Permanent Address is same as Current Address
                                                </label>
                                                {!formData.sameAsCurrent && (
                                                    <InputGroup label="Permanent Address" name="permanentAddress" value={formData.permanentAddress} onChange={handleChange} isTextarea />
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-3 mb-6">
                                                <span className="w-1.5 h-6 bg-emerald-500 rounded-full"></span>
                                                <h3 className="text-xl font-bold text-slate-800">Emergency Contact</h3>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <InputGroup label="Contact Name" name="emergencyContactName" value={formData.emergencyContactName} onChange={handleChange} />
                                                <InputGroup label="Relation" name="emergencyContactRelation" value={formData.emergencyContactRelation} onChange={handleChange} />
                                                <InputGroup label="Phone Number" name="emergencyContactNumber" value={formData.emergencyContactNumber} onChange={handleChange} icon={<Phone />} />
                                                <div className="md:col-span-2 mt-2">
                                                    <InputGroup label="Emergency Contact Address" name="emergencyContactAddress" value={formData.emergencyContactAddress} onChange={handleChange} isTextarea placeholder="Full residential address of the emergency contact..." />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* STEP 4: Financial Defaults */}
                                {currentStep === 4 && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 mb-8">
                                            <span className="w-1.5 h-6 bg-orange-500 rounded-full"></span>
                                            <h3 className="text-xl font-bold text-slate-800">Banking & Salary</h3>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <InputGroup label="Base Monthly Salary (₹)" name="monthlySalary" value={formData.monthlySalary} onChange={handleChange} icon={<IndianRupee />} placeholder="25000" />
                                            <InputGroup label="Account Holder Name" name="accountHolderName" value={formData.accountHolderName} onChange={handleChange} />
                                            <InputGroup label="Account Number" name="accountNumber" value={formData.accountNumber} onChange={handleChange} />
                                            <InputGroup label="Bank Name" name="bankName" value={formData.bankName} onChange={handleChange} placeholder="State Bank of India" />
                                            <InputGroup label="IFSC Code" name="ifscCode" value={formData.ifscCode} onChange={handleChange} />
                                            <InputGroup label="UPI ID (Optional)" name="upiId" value={formData.upiId} onChange={handleChange} placeholder="name@upi" />
                                        </div>
                                    </div>
                                )}

                                {/* STEP 5: Documents */}
                                {currentStep === 5 && (
                                    <div className="space-y-8">
                                        <div className="bg-orange-50 border border-orange-100 p-4 rounded-2xl flex items-start gap-4">
                                            <ShieldCheck className="text-orange-500 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold text-orange-900">Identity Verification</p>
                                                <p className="text-sm font-semibold text-orange-700 mt-1">Please provide accurate identification details. These documents are securely stored.</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <InputGroup label="Aadhaar Number" name="aadharNumber" value={formData.aadharNumber} onChange={handleChange} placeholder="0000 0000 0000" />
                                            <InputGroup label="PAN Number" name="panNumber" value={formData.panNumber} onChange={handleChange} placeholder="ABCDE1234F" />
                                        </div>

                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                                            <FileUploadZone label="Profile Photo" file={files.profile} onFileSelect={(f) => handleFileChange('profile', f)} />
                                            <FileUploadZone label="Aadhaar Front" file={files.aadharFront} onFileSelect={(f) => handleFileChange('aadharFront', f)} />
                                            <FileUploadZone label="Aadhaar Back" file={files.aadharBack} onFileSelect={(f) => handleFileChange('aadharBack', f)} />
                                            <FileUploadZone label="PAN Card" file={files.pan} onFileSelect={(f) => handleFileChange('pan', f)} />
                                            <FileUploadZone label="Police Verif. (Opt)" file={files.police} onFileSelect={(f) => handleFileChange('police', f)} />
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>

                        {/* Action Buttons */}
                        <div className="mt-10 pt-6 border-t border-slate-100 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={handleBack}
                                disabled={isSubmitting}
                                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${currentStep === 1 || isSubmitting ? 'opacity-0 pointer-events-none' : 'text-slate-500 hover:bg-slate-100'}`}
                            >
                                <ChevronLeft size={18} /> Back
                            </button>

                            {currentStep < 5 ? (
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="flex items-center gap-2 px-8 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold transition-all shadow-md active:scale-95"
                                >
                                    Next Step <ChevronRight size={18} />
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex items-center justify-center gap-2 px-8 py-3.5 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 disabled:cursor-not-allowed text-white rounded-xl font-black transition-all shadow-md active:scale-95 min-w-[220px]"
                                >
                                    {isSubmitting ? (
                                        <><Loader2 size={20} className="animate-spin" /> Processing...</>
                                    ) : (
                                        "Complete Onboarding"
                                    )}
                                </button>
                            )}
                        </div>
                    </form>
                </main>
            </div>
            {toastConfig && <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />}
        </div>
    );
}

// ----- Reusable Components -----

function InputGroup({ label, type = 'text', name, value, onChange, icon, placeholder, isTextarea, max }) {
    return (
        <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">{label}</label>
            <div className="relative">
                {icon && (
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                        {icon}
                    </div>
                )}
                {isTextarea ? (
                    <textarea
                        name={name} value={value} onChange={onChange} placeholder={placeholder} rows="3"
                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-orange-500 outline-none transition-colors"
                    />
                ) : (
                    <input
                        type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} max={max}
                        className={`w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-3.5 pr-4 text-slate-900 font-bold focus:border-orange-500 outline-none transition-colors ${icon ? 'pl-11' : 'pl-4'}`}
                    />
                )}
            </div>
        </div>
    );
}

function FileUploadZone({ label, file, onFileSelect }) {
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            onFileSelect(e.target.files[0]);
        }
    };

    return (
        <label className={`flex flex-col items-center justify-center border-2 border-dashed ${file ? 'border-orange-500 bg-orange-50' : 'border-slate-200 bg-slate-50'} rounded-2xl p-2 cursor-pointer hover:bg-orange-50 hover:border-orange-200 transition-colors group aspect-square text-center relative overflow-hidden`}>
            {file ? (
                <>
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 shadow-sm mb-2">
                        <CheckCircle2 size={20} />
                    </div>
                    <p className="text-[10px] font-bold text-orange-700 px-1 truncate w-full text-center">{file.name}</p>
                    <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); onFileSelect(null); }}
                        className="absolute top-2 right-2 bg-white/80 p-1 rounded-full text-slate-400 hover:text-red-500 shadow-sm"
                    >
                        <X size={14} />
                    </button>
                </>
            ) : (
                <>
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-slate-400 group-hover:text-orange-500 shadow-sm mb-3 transition-colors">
                        <UploadCloud size={20} />
                    </div>
                    <p className="text-xs font-bold text-slate-600 line-clamp-2 px-1">{label}</p>
                </>
            )}
            <input type="file" className="hidden" accept="image/*,.pdf" onChange={handleFileChange} />
        </label>
    );
}
