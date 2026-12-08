import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { Link } from 'react-router-dom'
import { statusLabel, categoryLabel } from '../lib/data'
const markerIcon = L.divIcon({ className:'civic-marker', html:'<span></span>', iconSize:[24,24], iconAnchor:[12,12] })
function ClickCapture({ onPick }) { useMapEvents({ click(e){onPick?.({lat:e.latlng.lat,lng:e.latlng.lng})} }); return null }
export function LocationPicker({ value, onChange }) {
  const center = value ? [value.lat,value.lng] : [22.5726,88.3639]
  return <div className="picker-map"><MapContainer center={center} zoom={value?16:12} scrollWheelZoom style={{height:'100%',width:'100%'}} key={value?'selected':'default'}><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><ClickCapture onPick={onChange}/>{value&&<Marker position={[value.lat,value.lng]} icon={markerIcon}><Popup>Selected report location</Popup></Marker>}</MapContainer><div className="map-hint">Click the map to drop a pin</div></div>
}
export function IssueMap({ reports, height=460 }) {
  return <div className="issue-map" style={{height}}><MapContainer center={[22.5726,88.3639]} zoom={12} scrollWheelZoom><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>{reports.filter(r=>r.latitude != null && r.longitude != null).map(r=><Marker key={r.id} position={[r.latitude,r.longitude]} icon={markerIcon}><Popup><div className="map-popup"><b>{r.title}</b><span>{categoryLabel(r.category)} · {statusLabel(r.status)}</span><small>{r.locality || r.address}</small><Link to={`/reports/${r.id}`}>View report →</Link></div></Popup></Marker>)}</MapContainer></div>
}
