import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Building2, Warehouse, ChevronRight, X,
  AlertTriangle, CheckCircle, TrendingUp, ZoomIn, ZoomOut, RotateCcw, Calendar
} from 'lucide-react'
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  Line
} from 'react-simple-maps'
import clsx from 'clsx'

// Map data URL (TopoJSON)
const GEO_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"

const SITES = [
  { id: 'F1',  type: 'Factory', label: 'Manufacturing Hub', city: 'North Bergen', lat: 40.7831, lng: -74.0202 },
  { id: 'DC1', type: 'DC',      label: 'Regional DC',       city: 'Chicago',      lat: 41.8781, lng: -87.6298 },
  { id: 'DC2', type: 'DC',      label: 'Regional DC',       city: 'Dallas',       lat: 32.7767, lng: -96.7970 },
  { id: 'DC3', type: 'DC',      label: 'Regional DC',       city: 'Atlanta',      lat: 33.7490, lng: -84.3880 },
  { id: 'DC4', type: 'DC',      label: 'Distribution Hub',  city: 'Los Angeles',  lat: 34.0522, lng: -118.2437 },
  { id: 'DC5', type: 'DC',      label: 'Northeast DC',      city: 'Jersey City',  lat: 40.7178, lng: -74.0431 },
]

function getStatus(endInv, safetyStock, maxStock) {
  if (endInv < safetyStock) return 'shortage'
  if (endInv > maxStock)    return 'excess'
  return 'healthy'
}

const STATUS_META = {
  shortage: { label: 'Shortage', color: '#EF4444', light: 'rgba(239,68,68,0.15)',  icon: AlertTriangle, glow: 'rgba(239,68,68,0.4)',  cls: 'text-red-400'     },
  healthy:  { label: 'Healthy',  color: '#10B981', light: 'rgba(16,185,129,0.15)', icon: CheckCircle,   glow: 'rgba(16,185,129,0.4)', cls: 'text-emerald-400' },
  excess:   { label: 'Excess',   color: '#3B82F6', light: 'rgba(59,130,246,0.15)',  icon: TrendingUp,    glow: 'rgba(59,130,246,0.4)', cls: 'text-blue-400'    },
}

function SelectionCard({ node, activeWeek, allWeeks, onSelectWeek, onClose }) {
  const [isOpen, setIsOpen] = useState(false)
  const dateStr = activeWeek?.weekDate || `Week ${activeWeek?.weekIndex}`

  return (
    <div className="bg-slate-800/40 rounded-lg border border-white/5 p-2 space-y-1.5 shadow-xl">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
            <Warehouse className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h3 className="text-[12px] font-black text-white tracking-tight leading-none">{node.label || node.city}</h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="px-1.5 py-0.5 rounded-md bg-purple-500/20 text-purple-400 text-[7px] font-black uppercase tracking-widest border border-purple-500/30">
                {node.type}
              </span>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">{node.id}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative">
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between bg-slate-900/60 border border-slate-700/50 hover:border-slate-500 px-3 py-1.5 rounded-lg transition-all"
        >
          <div className="flex items-center gap-2">
            <Calendar className="w-3 h-3 text-slate-400" />
            <span className="text-[10px] font-bold text-white tracking-tight">{dateStr}</span>
          </div>
          <ChevronRight className={clsx("w-3 h-3 text-slate-600 transition-transform", isOpen && "rotate-90")} />
        </button>

        <AnimatePresence>
          {isOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute left-0 right-0 top-full mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 max-h-[200px] overflow-y-auto custom-scrollbar"
              >
                {allWeeks.map((wk) => (
                  <button
                    key={wk.weekIndex}
                    onClick={() => { onSelectWeek(wk.weekIndex); setIsOpen(false) }}
                    className={clsx(
                      "w-full flex items-center justify-between px-4 py-2.5 text-[10px] font-bold hover:bg-blue-600/10 transition-colors border-b border-white/5",
                      wk.weekIndex === activeWeek?.weekIndex ? "text-blue-400 bg-blue-600/5" : "text-slate-400/80"
                    )}
                  >
                    <span>{wk.weekDate}</span>
                    <span className="text-[9px] font-mono opacity-60">Week {wk.weekIndex}</span>
                  </button>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function NodeDetailPane({ node, weekData, activeWeekIndex, onClose, allWeeks, onSelectWeek }) {
  const wk = weekData.find(w => w.weekIndex === activeWeekIndex) || weekData[0]
  const activeWeek = allWeeks.find(w => w.weekIndex === activeWeekIndex)
  const meta = wk ? STATUS_META[wk.status] : STATUS_META.healthy

  return (
    <div className="flex flex-col h-full bg-[#0f172a] p-2.5 space-y-2 overflow-hidden">
      <SelectionCard 
        node={node} 
        activeWeek={activeWeek} 
        allWeeks={allWeeks} 
        onSelectWeek={onSelectWeek} 
        onClose={onClose} 
      />

      {wk && (
        <>
          {/* Pipeline Status Card */}
          <div className="bg-slate-800/40 rounded-xl border border-white/5 p-2.5 space-y-1.5 shadow-xl">
             <div className="flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                <h4 className="text-[10px] font-black text-white/90 uppercase tracking-widest">Pipeline Status</h4>
             </div>
             <div className="space-y-1">
               {[
                 { label: 'Planned Prod', val: wk.plannedProd, color: 'text-amber-400' },
                 { label: 'Confirm Prod', val: wk.confirmProd, color: 'text-slate-300' },
               ].map((item, i) => (
                 <div key={i} className="flex justify-between items-center group">
                   <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter group-hover:text-slate-400 transition-colors uppercase tracking-tight">{item.label}</span>
                   <span className={clsx("font-mono text-[10px] font-black", item.color)}>
                     {Math.round(item.val).toLocaleString()}
                   </span>
                 </div>
               ))}
             </div>
          </div>

          {/* Flow Summary Card */}
          <div className="bg-slate-800/40 rounded-xl border border-white/5 overflow-hidden shadow-xl">
             {/* Status Header Bar */}
             <div className="px-3 py-1.5 flex items-center gap-2" style={{ background: meta.light, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
               <meta.icon className="w-3 h-3" style={{ color: meta.color }} />
               <h4 className="text-[10px] font-black uppercase tracking-widest" style={{ color: meta.color }}>
                 {meta.label}
               </h4>
             </div>

             <div className="p-2.5 space-y-1.5">
               {[
                 { label: 'End Inventory',          val: wk.endInv,      color: 'text-white', bold: true },
                 { label: 'Safety Stock',           val: wk.safetyStock, suffix: '(min)', color: 'text-slate-300' },
                 { label: 'Max Stock',              val: wk.maxStock,    suffix: '(max)', color: 'text-slate-300' },
                 { label: 'Demand',                 val: wk.demand,      color: 'text-slate-300' },
                 { label: 'Supply',                 val: wk.supply,      color: 'text-slate-300' },
                 { label: 'Shortage',               val: wk.shortage,    color: wk.shortage > 0 ? 'text-red-400' : 'text-slate-500' },
                 { label: 'Excess',                 val: wk.excess,      color: wk.excess > 0 ? 'text-amber-400' : 'text-slate-500' },
               ].map((item, i) => (
                 <div key={i} className="flex justify-between items-center group">
                   <div className="flex items-center gap-1.5">
                     <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tight">{item.label}</span>
                     {item.suffix && <span className="text-[8px] text-slate-600 font-medium italic lowercase">{item.suffix}</span>}
                   </div>
                   <span className={clsx("font-mono text-[10px] font-black", item.color, item.bold && "underline decoration-slate-700 underline-offset-1")}>
                     {item.val != null ? Math.round(item.val).toLocaleString() : '—'}
                   </span>
                 </div>
               ))}

               <div className="h-px bg-slate-800/50 my-1" />

               {[
                 { label: 'ESTN%', suffix: '(shortage)', val: wk.avgEstnPct, color: wk.shortage > 0 ? 'text-red-400' : 'text-slate-500' },
                 { label: 'MSTN%', suffix: '(excess)',   val: wk.avgMstnPct, color: wk.excess > 0 ? 'text-amber-400' : 'text-slate-500' },
               ].map((item, i) => (
                 <div key={i} className="flex justify-between items-center group">
                   <div className="flex items-center gap-1.5">
                     <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tight">{item.label}</span>
                     {item.suffix && <span className="text-[8px] text-slate-600 font-medium italic lowercase">{item.suffix}</span>}
                   </div>
                   <span className={clsx("font-mono text-[10px] font-black", item.color)}>
                     {item.val != null ? `${Math.round(item.val)}%` : '—'}
                   </span>
                 </div>
               ))}
             </div>
          </div>
        </>
      )}
    </div>
  )
}

export default function NetworkMap({ data }) {
  const [selectedNode,    setSelectedNode]    = useState(null)
  const [activeWeekIndex, setActiveWeekIndex] = useState(null)
  const [zoom,            setZoom]            = useState(1)

  const allWeeks = useMemo(() => {
    if (!data?.length) return []
    const map = {}
    data.forEach(r => {
      if (!map[r.Week_Index]) map[r.Week_Index] = r.Week || null
    })
    return Object.keys(map)
      .map(k => ({ weekIndex: +k, weekDate: map[k] }))
      .sort((a, b) => a.weekIndex - b.weekIndex)
  }, [data])

  useEffect(() => {
    if (allWeeks.length && activeWeekIndex === null) setActiveWeekIndex(allWeeks[0].weekIndex)
  }, [allWeeks])

  const siteStatusForWeek = useMemo(() => {
    if (!data?.length || activeWeekIndex === null) return {}
    const result = {}
    SITES.forEach(site => {
      const rows = data.filter(r => r.Site === site.id && r.Week_Index === activeWeekIndex)
      if (!rows.length) { result[site.id] = 'healthy'; return }
      let endInv = 0, safetyStock = 0, maxStock = 0
      const seen = new Set()
      rows.forEach(r => {
        endInv += (r['End. Inventory'] || 0)
        const k = `${r.SKU}|${r.Site}`
        if (!seen.has(k)) {
          safetyStock += (r['Target Safety Stock (in Units)'] || 0)
          maxStock    += (r['Target Max Stock (in Units)'] || 0)
          seen.add(k)
        }
      })
      result[site.id] = getStatus(endInv, safetyStock, maxStock)
    })
    return result
  }, [data, activeWeekIndex])

  const siteWeekData = useMemo(() => {
    if (!data?.length || !selectedNode) return []
    const relevant = data.filter(r => r.Site === selectedNode.id)
    if (!relevant.length) return []
    const weeks = [...new Set(relevant.map(r => r.Week_Index))].sort((a, b) => a - b)
    return weeks.map(weekIdx => {
      const rows = relevant.filter(r => r.Week_Index === weekIdx)
      let endInv = 0, safetyStock = 0, maxStock = 0, demand = 0, supply = 0,
          backorder = 0, shortage = 0, excess = 0, estnPct = 0, mstnPct = 0,
          estnCount = 0, mstnCount = 0, startInv = 0, plannedProd = 0, confirmProd = 0, forecast = 0
      const seen = new Set()
      rows.forEach(r => {
        endInv      += (r['End. Inventory'] || 0)
        startInv    += (r['Start Inventory'] || 0)
        demand      += (r['Total Demand'] || 0)
        forecast    += (r['Total Forecast/Order'] || 0)
        supply      += (r['Total Supply'] || 0)
        backorder   += (r['End. Backorder'] || 0)
        plannedProd += (r['Planned Prod'] || 0)
        confirmProd += (r['Confirm Prod'] || 0)
        shortage    += (r['Shortage'] || 0)
        excess      += (r['Excess'] || 0)
        if (r['ESTN%'] !== undefined) { estnPct += (r['ESTN%'] || 0); estnCount++ }
        if (r['MSTN%'] !== undefined) { mstnPct += (r['MSTN%'] || 0); mstnCount++ }
        const k = `${r.SKU}|${r.Site}`
        if (!seen.has(k)) {
          safetyStock += (r['Target Safety Stock (in Units)'] || 0)
          maxStock    += (r['Target Max Stock (in Units)'] || 0)
          seen.add(k)
        }
      })
      return {
        weekIndex:   weekIdx,
        weekDate:    rows[0]?.Week || null,
        endInv, safetyStock, maxStock, demand, supply, backorder, shortage, excess,
        startInv, plannedProd, confirmProd, forecast,
        fillRate:    demand > 0 ? (Math.min(1.0, (supply / demand)) * 100) : 100,
        avgEstnPct:  estnCount > 0 ? estnPct / estnCount : null,
        avgMstnPct:  mstnCount > 0 ? mstnCount > 0 ? mstnPct / mstnCount : null : null,
        status:      getStatus(endInv, safetyStock, maxStock),
      }
    })
  }, [data, selectedNode])

  const siteFlows = useMemo(() => {
    if (!data?.length) return {}
    const flows = {}
    data.forEach(r => { flows[r.Site] = (flows[r.Site] || 0) + (r['Total Supply'] || 0) })
    return flows
  }, [data])

  const flowVals = Object.values(siteFlows).filter(Boolean)
  const minFlow  = Math.min(...flowVals)
  const maxFlow  = Math.max(...flowVals)
  const flowToStroke = (id) => {
    const f = siteFlows[id] || 0
    if (!f || maxFlow === minFlow) return 1.5
    return 1.5 + ((f - minFlow) / (maxFlow - minFlow)) * 4.5
  }

  return (
    <div className="flex-1 flex gap-4 min-h-0 overflow-hidden">

      {/* ── LEFT: MAP ── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        <div
          className="flex-1 relative rounded-3xl overflow-hidden shadow-2xl border border-slate-800 bg-[#0f172a]"
        >
          {/* High-Tech Grid Overlay */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
            style={{ backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)', backgroundSize: '24px 24px' }} 
          />

          {/* Title Overlay */}
          <div className="absolute top-6 left-8 z-20 pointer-events-none">
            <h3 className="text-2xl font-black text-white/90 tracking-tighter uppercase italic flex items-center gap-3">
              <div className="w-1.5 h-6 bg-blue-500 rounded-full" />
              USA Map
            </h3>
          </div>

          {/* Zoom Controls */}
          <div className="absolute bottom-8 right-8 z-30 flex items-center gap-1.5 bg-slate-900/80 backdrop-blur border border-white/5 p-1.5 rounded-2xl shadow-2xl">
            <button
              onClick={() => setZoom(z => Math.min(4, z + 0.2))}
              className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all active:scale-95"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-slate-800 mx-1" />
            <button
              onClick={() => setZoom(z => Math.max(0.5, z - 0.2))}
              className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all active:scale-95"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-slate-800 mx-1" />
            <button
              onClick={() => setZoom(1)}
              className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Legend Overlay */}
          <div
            className="absolute bottom-8 left-8 z-20 flex flex-wrap items-center gap-6 px-6 py-3 rounded-2xl bg-slate-900/80 backdrop-blur border border-white/5 shadow-2xl"
          >
            <span className="text-[10px] font-black text-white uppercase tracking-widest mr-2">Legend:</span>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">DC</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">Factory</span>
            </div>
            <div className="w-px h-4 bg-slate-700" />
            <div className="flex items-center gap-2">
              <div className="w-5 h-0.5 bg-[#334155] rounded-full" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">Default Routes</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-0.5 bg-[#60a5fa] rounded-full shadow-[0_0_8px_rgba(96,165,250,0.6)]" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">Selected Routes</span>
            </div>
          </div>

          {/* Map Viewport */}
          <div className="absolute inset-0">
            <ComposableMap
              projection="geoAlbersUsa"
              projectionConfig={{ scale: 1000 }}
              style={{ width: "100%", height: "100%" }}
            >
              <motion.g
                animate={{ scale: zoom, originX: 0.5, originY: 0.5 }}
                transition={{ type: "spring", stiffness: 150, damping: 20 }}
              >
                {/* Visual Glow Filters */}
                <defs>
                   <filter id="glow">
                      <feGaussianBlur stdDeviation="1" result="coloredBlur" />
                      <feMerge>
                         <feMergeNode in="coloredBlur" />
                         <feMergeNode in="SourceGraphic" />
                      </feMerge>
                   </filter>
                   <filter id="path-glow">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                   </filter>
                </defs>

                <Geographies geography={GEO_URL}>
                  {({ geographies }) =>
                    geographies.map((geo) => (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        style={{
                          default: { fill: "#1e293b", stroke: "#334155", strokeWidth: 0.75, outline: "none" },
                          hover:   { fill: "#334155", stroke: "#475569", strokeWidth: 1, outline: "none" },
                          pressed: { fill: "#0f172a", outline: "none" }
                        }}
                      />
                    ))
                  }
                </Geographies>

                {/* Connection Lines (Flows) */}
                <g filter="url(#glow)">
                  {SITES.filter(s => s.type === 'DC').map(dc => {
                    const fromCoords = [-74.0202, 40.7831] // Factory (F1)
                    const toCoords   = [dc.lng, dc.lat]
                    const sw = flowToStroke(dc.id)
                    const isSelected = selectedNode?.id === dc.id || selectedNode?.id === 'F1'
                    
                    return (
                      <Line
                        key={`flow-${dc.id}`}
                        from={fromCoords}
                        to={toCoords}
                        stroke={isSelected ? "#60a5fa" : "#334155"}
                        strokeWidth={sw}
                        strokeLinecap="round"
                        opacity={isSelected ? 0.9 : 0.4}
                      />
                    )
                  })}
                </g>

                {/* Site Markers */}
                {SITES.map(site => {
                  const status = siteStatusForWeek[site.id] || 'healthy'
                  const meta = STATUS_META[status]
                  const nodeColor = site.type === 'Factory' ? '#F59E0B' : meta.color
                  const isSelected = selectedNode?.id === site.id

                  return (
                    <Marker 
                      key={site.id} 
                      coordinates={[site.lng, site.lat]}
                      onClick={() => setSelectedNode(prev => prev?.id === site.id ? null : site)}
                    >
                      <g className="cursor-pointer">
                        {/* Selected Pulsing Aura */}
                        {isSelected && (
                          <motion.circle
                            r="15"
                            fill="transparent"
                            stroke={nodeColor}
                            strokeWidth="2"
                            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 0, 0.6] }}
                            transition={{ repeat: Infinity, duration: 2.5 }}
                          />
                        )}

                        {/* Outer Soft Glow */}
                        <circle r={isSelected ? 8 : 6} fill={nodeColor} opacity={0.3} filter="url(#glow)" />
                        
                        {/* Main Interaction Circle */}
                        <motion.circle
                          r={isSelected ? 5 : 4}
                          fill={nodeColor}
                          stroke="#020617"
                          strokeWidth="2"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          whileHover={{ scale: 1.4, transition: { duration: 0.2 } }}
                        />

                        {/* Label (Only when zooming in or selected) */}
                        <g transform={`translate(0, ${isSelected ? 14 : 10})`}>
                           <rect 
                             x="-25" y="-7" width="50" height="13" rx="4" 
                             fill="rgba(2, 6, 23, 0.9)" 
                             className={clsx("transition-opacity", isSelected ? "opacity-100" : "opacity-0")}
                           />
                           <text
                             textAnchor="middle"
                             fontSize="7"
                             fontWeight="900"
                             className={clsx("transition-all uppercase tracking-tighter", isSelected ? "opacity-100" : "opacity-0")}
                             fill={isSelected ? "#fff" : nodeColor}
                           >
                             {site.city}
                           </text>
                        </g>
                      </g>
                    </Marker>
                  )
                })}
              </motion.g>
            </ComposableMap>
          </div>
        </div>
      </div>

      {/* ── RIGHT: DETAIL PANE ── */}
      <div
        className="w-[320px] flex-shrink-0 flex flex-col rounded-3xl overflow-hidden border border-slate-800 shadow-2xl relative bg-slate-900 shadow-black"
      >
      {/* Content Area */}
      <AnimatePresence mode="wait">
        {selectedNode ? (
          <motion.div
            key={selectedNode.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col min-h-0"
          >
            <NodeDetailPane
              node={selectedNode}
              weekData={siteWeekData}
              activeWeekIndex={activeWeekIndex}
              onClose={() => setSelectedNode(null)}
              allWeeks={allWeeks}
              onSelectWeek={setActiveWeekIndex}
            />
          </motion.div>
        ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-6"
              style={{ minHeight: 400 }}
            >
              <div className="relative">
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }} 
                  animate={{ scale: 1, opacity: 1 }} 
                  className="w-20 h-20 rounded-[2rem] flex items-center justify-center bg-slate-800 shadow-2xl border border-white/5 relative z-10"
                >
                  <Warehouse className="w-10 h-10 text-slate-600" />
                </motion.div>
                <div className="absolute inset-0 bg-blue-500/10 blur-3xl rounded-full" />
              </div>

              <div>
                <p className="text-base font-black text-white tracking-tight uppercase italic">No Site Selected</p>
                <p className="text-[11px] text-slate-500 mt-2 leading-relaxed font-bold tracking-wide">
                  Select a planning horizon to analyze or click a node on the map to inspect its supply chain health.
                </p>
              </div>

              <div className="w-full space-y-2 mt-4 overflow-y-auto max-h-[250px] custom-scrollbar pr-1">
                {SITES.map(site => {
                  const status = siteStatusForWeek[site.id] || 'healthy'
                  const meta   = STATUS_META[status]
                  return (
                    <button
                      key={site.id}
                      onClick={() => setSelectedNode(site)}
                      className="w-full flex items-center gap-4 px-4 py-3 rounded-2xl border border-slate-800 hover:border-slate-600 bg-slate-800/20 hover:bg-slate-700/40 transition-all text-left group overflow-hidden relative shadow-sm"
                    >
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: site.type === 'Factory' ? '#F59E0B' : meta.color, boxShadow: `0 0 10px ${site.type === 'Factory' ? '#F59E0B' : meta.color}40` }} />
                      <div className="flex-1 min-w-0">
                        <span className="text-[11px] font-black text-slate-300 group-hover:text-white uppercase block leading-tight">{site.id}</span>
                        <span className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">{site.city}</span>
                      </div>
                      <span className="text-[10px] font-black tracking-tighter transition-colors group-hover:text-white" style={{ color: meta.color }}>{meta.label}</span>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
