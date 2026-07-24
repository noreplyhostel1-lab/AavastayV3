import { supabase } from '../../../lib/supabase'

export const getAdminScope = async () => {
  let adminId = null
  let adminCode = null

  try {
    const { data: { session } } = await supabase.auth.getSession()
    adminId = session?.user?.id || null
  } catch (_) {
    adminId = null
  }

  try {
    const { data, error } = await supabase.rpc('get_current_admin_code')
    if (!error && data) {
      adminCode = String(data)
    }
  } catch (_) {
    adminCode = null
  }

  if (!adminCode) {
    try {
      const { data, error } = await supabase.rpc('get_admin_student_id_info')
      if (!error) {
        const row = Array.isArray(data) ? data[0] : data
        const adminNumber = row?.admin_number
        const code = row?.admin_code
        if (code) adminCode = String(code)
        if (!adminCode && typeof adminNumber === 'number') {
          adminCode = `H${adminNumber}S`
        }
      }
    } catch (_) {
      adminCode = null
    }
  }

  return { adminId, adminCode }
}

export const applyAdminHostelFilter = (query, adminId) => {
  if (!adminId) return query
  return query.eq('admin_id', adminId)
}

export const applyAdminCodeFilter = (query, adminCode, adminId, adminCodeColumn = 'admin_code', fallbackAdminIdColumn = 'created_by') => {
  if (adminCode) {
    return query.eq(adminCodeColumn, adminCode)
  }
  if (adminId && fallbackAdminIdColumn) {
    return query.eq(fallbackAdminIdColumn, adminId)
  }
  return query
}
