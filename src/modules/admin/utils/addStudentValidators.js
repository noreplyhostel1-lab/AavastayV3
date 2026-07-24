export function sanitizeNumeric(value) {
  return String(value || '').replace(/\D+/g, '')
}

export function sanitizeAlpha(value) {
  return String(value || '').replace(/[^a-zA-Z ]+/g, '')
}

export function sanitizePAN(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function isValidMobile(value) {
  return typeof value === 'string' && value.length === 10
}

export function isValidAadhar(value) {
  return typeof value === 'string' && value.length === 12
}
