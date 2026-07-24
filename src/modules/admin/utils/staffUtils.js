export const validateStaffStep = (currentStep, formData) => {
    if (currentStep === 1) {
        if (!formData.staffName.trim()) return "Full Name is required.";
        if (!formData.fatherName.trim()) return "Father's Name is required.";
        if (!formData.contactNumber || formData.contactNumber.length !== 10) return "Valid 10-digit Mobile Number is required.";
        if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) return "Valid Email is required.";
        if (!formData.dateOfBirth) return "Date of Birth is required.";

        const dob = new Date(formData.dateOfBirth);
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const monthDiff = today.getMonth() - dob.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
            age--;
        }
        if (age < 18) return "Staff must be at least 18 years old.";

        if (!formData.gender) return "Gender is required.";
        if (!formData.bloodGroup) return "Blood Group is required.";
        if (!formData.maritalStatus) return "Marital Status is required.";
    }
    if (currentStep === 2) {
        if (!formData.assignedHostel) return "Assigned Hostel is required.";
        if (!formData.staffRole) return "Staff Role is required.";
        if (!formData.employmentType) return "Employment Type is required.";
    }
    if (currentStep === 3) {
        if (!formData.address.trim()) return "Current Address is required.";
        if (!formData.permanentAddress.trim()) return "Permanent Address is required.";
        if (!formData.emergencyContactName.trim()) return "Emergency Contact Name is required.";
        if (!formData.emergencyContactNumber || formData.emergencyContactNumber.length !== 10) return "Valid 10-digit Emergency Contact Number is required.";
        if (!formData.emergencyContactRelation.trim()) return "Emergency Contact Relation is required.";
    }
    if (currentStep === 4) {
        if (!formData.monthlySalary) return "Base Monthly Salary is required.";
        if (!formData.accountHolderName.trim()) return "Account Holder Name is required.";
        if (!formData.accountNumber) return "Account Number is required.";
        if (!formData.ifscCode || formData.ifscCode.length < 11) return "Valid 11-char IFSC Code is required.";
        if (!formData.bankName.trim()) return "Bank Name is required.";
    }
    return null;
};

export const sanitizeStaffInput = (name, rawValue, type, checked, prevFormData) => {
    let value = rawValue;
    if (name === 'contactNumber' || name === 'emergencyContactNumber') {
        value = value.replace(/\D/g, '').slice(0, 10);
    } else if (name === 'accountNumber' || name === 'monthlySalary') {
        value = value.replace(/\D/g, ''); // strict numeric only! No max limits, just pure numbers.
    } else if (name === 'aadharNumber') {
        value = value.replace(/\D/g, '').slice(0, 12);
    } else if (name === 'panNumber' || name === 'ifscCode') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (name === 'panNumber') value = value.slice(0, 10);
        if (name === 'ifscCode') value = value.slice(0, 11);
    } else if (name === 'staffName' || name === 'fatherName' || name === 'accountHolderName' || name === 'emergencyContactName') {
        value = value.replace(/[^a-zA-Z\s]/g, '');
    }

    return {
        [name]: type === 'checkbox' ? checked : value,
        ...(name === 'sameAsCurrent' && checked ? { permanentAddress: prevFormData.address } : {}),
        ...(name === 'sameAsCurrent' && !checked ? { permanentAddress: '' } : {})
    };
};
