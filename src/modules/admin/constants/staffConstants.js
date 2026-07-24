export const INITIAL_STAFF_FORM_DATA = {
    staffName: '', fatherName: '', contactNumber: '', email: '', dateOfBirth: '', gender: '',
    bloodGroup: '', maritalStatus: '', medicalConditions: '',
    address: '', permanentAddress: '', sameAsCurrent: false,
    emergencyContactName: '', emergencyContactNumber: '', emergencyContactRelation: '', emergencyContactAddress: '',
    staffRole: '', employmentType: '', dateOfJoining: '', assignedHostel: '',
    monthlySalary: '', accountHolderName: '', accountNumber: '', ifscCode: '', bankName: '', upiId: '',
    aadharNumber: '', panNumber: ''
};

export const INITIAL_STAFF_FILES = {
    profile: null,
    aadharFront: null,
    aadharBack: null,
    pan: null,
    police: null
};

// Icons will be imported dynamically or mapped in the UI to keep constants pure, 
// but for simplicity we can store just titles and IDs here.
export const STAFF_ONBOARDING_STEPS = [
    { id: 1, title: 'Personal Info', iconName: 'User' },
    { id: 2, title: 'Employment', iconName: 'Briefcase' },
    { id: 3, title: 'Address', iconName: 'MapPin' },
    { id: 4, title: 'Financial', iconName: 'IndianRupee' },
    { id: 5, title: 'Documents', iconName: 'FileText' }
];
