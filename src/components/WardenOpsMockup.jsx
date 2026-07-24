import React, { useState } from 'react'

export default function WardenOpsMockup() {
  const [leaveStatus, setLeaveStatus] = useState('pending')
  const [visitorStatus, setVisitorStatus] = useState('pending')

  return (
    <div className="w-full max-w-sm space-y-4">
      {/* Weekend Leave Card */}
      <div className={`bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-500 border-l-4 relative overflow-hidden ${leaveStatus === 'pending' ? 'border-amber-400' : leaveStatus === 'approved' ? 'border-emerald-500' : 'border-rose-500'}`}>
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="font-bold text-slate-900">Weekend Leave</div>
            <div className="text-sm font-medium text-slate-500 mt-0.5">Rahul Sharma • Room 204</div>
          </div>
          <div className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
            leaveStatus === 'pending' ? 'bg-amber-100 text-amber-700' :
            leaveStatus === 'approved' ? 'bg-emerald-100 text-emerald-700' :
            'bg-rose-100 text-rose-700'
          }`}>
            {leaveStatus.charAt(0).toUpperCase() + leaveStatus.slice(1)}
          </div>
        </div>
        {leaveStatus === 'pending' && (
          <div className="flex gap-3 animate-fadeIn relative z-10">
            <button 
              onClick={() => setLeaveStatus('rejected')}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-rose-50 rounded-lg text-center text-sm font-bold text-slate-600 hover:text-rose-600 transition-colors"
            >
              Reject
            </button>
            <div className="flex-1 relative">
              {/* Pulsing indicator for interactivity */}
              <div className="absolute -inset-1 bg-orange-400 rounded-lg opacity-30 animate-ping"></div>
              <button 
                onClick={() => setLeaveStatus('approved')}
                className="w-full h-full relative py-2.5 bg-orange-600 hover:bg-orange-700 rounded-lg text-center text-sm font-bold text-white shadow-lg shadow-orange-600/30 transition-all active:scale-95 overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                Approve
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Visitor Pass Card */}
      <div className={`bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-500 border-l-4 ${visitorStatus === 'pending' ? 'border-amber-400' : visitorStatus === 'approved' ? 'border-emerald-500' : 'border-rose-500'}`}>
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="font-bold text-slate-900">Visitor Pass</div>
            <div className="text-sm font-medium text-slate-500 mt-0.5">Amit Kumar (Father) • 2 Hrs</div>
          </div>
          <div className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
            visitorStatus === 'pending' ? 'bg-amber-100 text-amber-700' :
            visitorStatus === 'approved' ? 'bg-emerald-100 text-emerald-700' :
            'bg-rose-100 text-rose-700'
          }`}>
            {visitorStatus.charAt(0).toUpperCase() + visitorStatus.slice(1)}
          </div>
        </div>
        {visitorStatus === 'pending' && (
          <div className="flex gap-3 animate-fadeIn">
            <button 
              onClick={() => setVisitorStatus('rejected')}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-rose-50 rounded-lg text-center text-sm font-bold text-slate-600 hover:text-rose-600 transition-colors"
            >
              Deny
            </button>
            <button 
              onClick={() => setVisitorStatus('approved')}
              className="flex-1 py-2.5 bg-slate-900 hover:bg-black rounded-lg text-center text-sm font-bold text-white shadow-lg transition-all active:scale-95 relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              Allow
            </button>
          </div>
        )}
      </div>

      {/* Maintenance Card (Static but faded) */}
      <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] opacity-60 grayscale-[0.5]">
        <div className="flex justify-between items-start">
          <div>
            <div className="font-bold text-slate-900">AC Repair</div>
            <div className="text-sm font-medium text-slate-500 mt-0.5">Room 102</div>
          </div>
          <div className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">Resolved</div>
        </div>
      </div>
    </div>
  )
}
