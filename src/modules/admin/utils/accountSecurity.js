export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MOBILE_REGEX = /^[6-9]\d{9}$/
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/
export const AADHAAR_REGEX = /^\d{12}$/
export const OTP_REGEX = /^\d{6}$/
export const PASSWORD_UPPER_REGEX = /[A-Z]/
export const PASSWORD_LOWER_REGEX = /[a-z]/
export const PASSWORD_DIGIT_REGEX = /\d/
export const PASSWORD_SPECIAL_REGEX = /[^A-Za-z0-9]/

const stripDangerousChars = (value) => String(value || '').replace(/[<>`"\\]/g, '').replace(/[\u0000-\u001F\u007F]/g, '')

export function sanitizeName(value, maxLength = 100) {
  return stripDangerousChars(value)
    .replace(/[^a-zA-Z\s.'-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeEmail(value, maxLength = 254) {
  return stripDangerousChars(value)
    .toLowerCase()
    .replace(/\s+/g, '')
    .slice(0, maxLength)
}

export function sanitizeMobile(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 10)
}

export function sanitizeAadhaar(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 12)
}

export function sanitizeOtp(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 6)
}

export function sanitizeBankName(value, maxLength = 120) {
  return stripDangerousChars(value)
    .replace(/[^a-zA-Z0-9\s&().,'/-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeAccountHolderName(value, maxLength = 100) {
  return stripDangerousChars(value)
    .replace(/[^a-zA-Z\s.'-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeAccountNumber(value, maxLength = 40) {
  return String(value || '').replace(/\D/g, '').slice(0, maxLength)
}

export function sanitizeIFSC(value) {
  return stripDangerousChars(value)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 11)
}

export function sanitizeBranchName(value, maxLength = 100) {
  return stripDangerousChars(value)
    .replace(/[^a-zA-Z0-9\s&().,'/-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeFreeText(value, maxLength = 200) {
  return stripDangerousChars(value)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function sanitizePasswordInput(value, maxLength = 128) {
  return String(value || '').replace(/[\u0000-\u001F\u007F]/g, '').slice(0, maxLength)
}

export function sanitizeAccountSettingsField(name, value) {
  switch (name) {
    case 'fullName':
      return sanitizeName(value)
    case 'primaryEmail':
    case 'alternateEmail':
      return sanitizeEmail(value)
    case 'mobile':
      return sanitizeMobile(value)
    case 'bankName':
      return sanitizeBankName(value)
    case 'accountHolderName':
      return sanitizeAccountHolderName(value)
    case 'accountNumber':
      return sanitizeAccountNumber(value)
    case 'ifscCode':
      return sanitizeIFSC(value)
    case 'branchName':
      return sanitizeBranchName(value)
    case 'aadhaarNumber':
      return sanitizeAadhaar(value)
    case 'aadhaarOtp':
      return sanitizeOtp(value)
    default:
      return sanitizeFreeText(value)
  }
}

export function getPasswordStrength(password) {
  const pwd = String(password || '')
  if (!pwd) return ''
  const lengthScore = pwd.length >= 12 ? 2 : pwd.length >= 8 ? 1 : 0
  const varietyScore = [PASSWORD_UPPER_REGEX, PASSWORD_LOWER_REGEX, PASSWORD_DIGIT_REGEX, PASSWORD_SPECIAL_REGEX].filter((regex) => regex.test(pwd)).length
  const total = lengthScore + varietyScore

  if (pwd.length < 8) return 'weak'
  if (total >= 5) return 'strong'
  if (total >= 3) return 'medium'
  return 'weak'
}

export function validateProfilePayload(payload) {
  const errors = {}
  const fullName = sanitizeName(payload.fullName)
  const mobile = sanitizeMobile(payload.mobile)
  const alternateEmail = sanitizeEmail(payload.alternateEmail)
  const primaryEmail = sanitizeEmail(payload.primaryEmail)

  if (!fullName) errors.fullName = 'Full name is required.'
  else if (fullName.length < 2) errors.fullName = 'Full name must be at least 2 characters.'

  if (mobile && !MOBILE_REGEX.test(mobile)) errors.mobile = 'Enter a valid 10-digit Indian mobile number.'
  if (alternateEmail && !EMAIL_REGEX.test(alternateEmail)) errors.alternateEmail = 'Alternate email address is invalid.'
  if (primaryEmail && !EMAIL_REGEX.test(primaryEmail)) errors.primaryEmail = 'Primary email address is invalid.'

  return {
    errors,
    sanitized: { fullName, mobile, alternateEmail, primaryEmail },
  }
}

export function validateBankPayload(payload) {
  const errors = {}
  const sanitized = {
    bankName: sanitizeBankName(payload.bankName),
    accountHolderName: sanitizeAccountHolderName(payload.accountHolderName),
    accountNumber: sanitizeAccountNumber(payload.accountNumber),
    ifscCode: sanitizeIFSC(payload.ifscCode),
    branchName: sanitizeBranchName(payload.branchName),
  }

  if (!sanitized.bankName) errors.bankName = 'Please choose your bank from the list.'
  if (!sanitized.accountHolderName) errors.accountHolderName = 'Please enter account holder name.'
  else if (sanitized.accountHolderName.length < 3) errors.accountHolderName = 'Account holder name should be at least 3 characters.'
  if (!sanitized.accountNumber) errors.accountNumber = 'Please enter your bank account number.'
  else if (sanitized.accountNumber.length < 6) errors.accountNumber = 'Account number looks too short.'
  if (!sanitized.ifscCode) errors.ifscCode = 'Please enter your IFSC code.'
  else if (!IFSC_REGEX.test(sanitized.ifscCode)) errors.ifscCode = 'Enter a valid IFSC code.'
  if (!sanitized.branchName) errors.branchName = 'Please enter your branch name.'

  return { errors, sanitized }
}

export function validatePasswordPayload(payload) {
  const errors = {}
  const currentPassword = sanitizePasswordInput(payload.currentPassword)
  const newPassword = sanitizePasswordInput(payload.newPassword)
  const confirmPassword = sanitizePasswordInput(payload.confirmPassword)

  if (!currentPassword) errors.currentPassword = 'Current password is required.'
  if (!newPassword) errors.newPassword = 'New password is required.'
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your new password.'
  if (newPassword && newPassword.length < 8) errors.newPassword = 'Password must be at least 8 characters.'
  if (newPassword && (!PASSWORD_UPPER_REGEX.test(newPassword) || !PASSWORD_LOWER_REGEX.test(newPassword) || !PASSWORD_DIGIT_REGEX.test(newPassword))) {
    errors.newPassword = 'Password must contain uppercase, lowercase, and a number.'
  }
  if (newPassword && currentPassword && newPassword === currentPassword) {
    errors.newPassword = 'New password must be different from the current password.'
  }
  if (newPassword && confirmPassword && newPassword !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return {
    errors,
    sanitized: { currentPassword, newPassword, confirmPassword },
  }
}
