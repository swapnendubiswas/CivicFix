import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, ArrowUpRight, ThumbsUp } from 'lucide-react'
import { categoryLabel, statusLabel } from '../lib/data'
import { formatDistanceToNow } from 'date-fns'
export function ReportCard({ report, votes = 0 }) { return <Link to={`/reports/${report.id}`} className="report-card"><div className="report-card-top"><span className="category-chip">{categoryLabel(report.category)}</span><span className={`status status-${report.status}`}>{statusLabel(report.status)}</span></div><h3>{report.title}</h3><p>{report.description}</p><div className="report-location"><MapPin size={14}/><span>{report.locality || report.address || 'Location not specified'}</span></div><div className="report-card-foot"><span><CalendarDays size={13}/>{formatDistanceToNow(new Date(report.created_at),{addSuffix:true})}</span><span><ThumbsUp size={13}/>{votes} support</span><b>{report.reference}<ArrowUpRight size={14}/></b></div></Link> }
