import { supabase } from './supabase'

export const CATEGORIES = [
  { value: 'roads', label: 'Roads & potholes', icon: '🛣️' },
  { value: 'waste', label: 'Garbage & waste', icon: '🗑️' },
  { value: 'water', label: 'Water supply', icon: '💧' },
  { value: 'drainage', label: 'Drainage & flooding', icon: '🌧️' },
  { value: 'streetlights', label: 'Streetlights', icon: '💡' },
  { value: 'public_property', label: 'Public property', icon: '🏛️' },
  { value: 'other', label: 'Other issue', icon: '📍' }
]
export const STATUSES = ['submitted', 'under_review', 'in_progress', 'resolved', 'rejected']
export const statusLabel = (s) => ({ submitted: 'Submitted', under_review: 'Under review', in_progress: 'In progress', resolved: 'Resolved', rejected: 'Rejected' }[s] || s)
export const categoryLabel = (c) => CATEGORIES.find(x => x.value === c)?.label || 'Other issue'

export async function getProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('id, full_name, role').eq('id', userId).single()
  if (error) throw error
  return data
}
export async function getReports({ search = '', category = 'all', status = 'all', mine = false, userId = null } = {}) {
  let q = supabase.from('reports').select('id, reference, title, description, category, status, address, locality, latitude, longitude, image_path, created_at, updated_at, reporter_id, profiles:profiles!reports_reporter_id_fkey(full_name)').order('created_at', { ascending: false })
  if (category !== 'all') q = q.eq('category', category)
  if (status !== 'all') q = q.eq('status', status)
  if (mine && userId) q = q.eq('reporter_id', userId)
  if (search.trim()) q = q.or(`title.ilike.%${search.trim()}%,description.ilike.%${search.trim()}%,locality.ilike.%${search.trim()}%,reference.ilike.%${search.trim()}%`)
  const { data, error } = await q
  if (error) throw error
  return data || []
}
export async function imageUrl(path) {
  if (!path) return null
  const { data } = supabase.storage.from('report-photos').getPublicUrl(path)
  return data.publicUrl
}
export async function createReport({ userId, values, file }) {
  let image_path = null
  if (file) {
    const ext = file.name.split('.').pop().toLowerCase()
    image_path = `${userId}/${crypto.randomUUID()}.${ext}`
    const { error: uploadError } = await supabase.storage.from('report-photos').upload(image_path, file, { cacheControl: '3600', upsert: false, contentType: file.type })
    if (uploadError) throw uploadError
  }
  const { data, error } = await supabase.from('reports').insert({ ...values, reporter_id: userId, image_path }).select('id, reference').single()
  if (error) {
    if (image_path) await supabase.storage.from('report-photos').remove([image_path])
    throw error
  }
  return data
}
export async function toggleVote(reportId, userId, alreadyVoted) {
  if (alreadyVoted) {
    const { error } = await supabase.from('report_votes').delete().eq('report_id', reportId).eq('user_id', userId)
    if (error) throw error
  } else {
    const { error } = await supabase.from('report_votes').insert({ report_id: reportId, user_id: userId })
    if (error) throw error
  }
}
export async function getVoteData(reportIds, userId) {
  if (!reportIds.length) return { counts: {}, mine: new Set() }
  const { data, error } = await supabase.from('report_votes').select('report_id,user_id').in('report_id', reportIds)
  if (error) throw error
  const counts = {}, mine = new Set()
  for (const v of data || []) { counts[v.report_id] = (counts[v.report_id] || 0) + 1; if (v.user_id === userId) mine.add(v.report_id) }
  return { counts, mine }
}
export async function getComments(reportId) {
  const { data, error } = await supabase.from('report_comments').select('id,body,created_at,profiles:profiles!report_comments_user_id_fkey(full_name)').eq('report_id', reportId).order('created_at')
  if (error) throw error
  return data || []
}
export async function addComment(reportId, userId, body) {
  const { error } = await supabase.from('report_comments').insert({ report_id: reportId, user_id: userId, body })
  if (error) throw error
}
export async function getStatusHistory(reportId) {
  const { data, error } = await supabase.from('report_status_history').select('id,old_status,new_status,note,created_at,profiles:profiles!report_status_history_changed_by_fkey(full_name)').eq('report_id', reportId).order('created_at')
  if (error) throw error
  return data || []
}
export async function updateReportStatus(reportId, status, note) {
  const { error } = await supabase.from('reports').update({ status, admin_note: note || null }).eq('id', reportId)
  if (error) throw error
}
