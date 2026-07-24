import React from 'react';
import { Building2 } from 'lucide-react';

export default function AttendanceRoomGroup({ group, attendance, handleStatusChange, showToast }) {
    return (
        <div className="bg-white rounded-2xl sm:rounded-[2rem] overflow-hidden border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] w-full">
            {/* Room Header Strip */}
            <div className="bg-orange-50/70 border-b border-orange-100/60 px-4 sm:px-6 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-3">
                    <div className="p-1.5 sm:p-2.5 bg-white rounded-lg sm:rounded-xl shadow-sm border border-orange-200/60 flex items-center justify-center">
                        <Building2 className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#ea580c]" />
                    </div>
                    <span className="font-[1000] text-sm sm:text-lg text-slate-800 tracking-tight">
                        {group.room === 'Unassigned' ? 'Unassigned' : `Room ${group.room}`}
                    </span>
                </div>
                <span className="bg-white text-[#ea580c] px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-[9px] sm:text-[11px] font-black uppercase tracking-widest border border-orange-100 shadow-sm">
                    {group.students.length} <span className="hidden sm:inline">Resident{group.students.length !== 1 ? 's' : ''}</span>
                </span>
            </div>

            {/* Students Rows */}
            <div className="divide-y divide-slate-50">
                {group.students.map((student) => {
                    const status = attendance.get(student.student_id) || 'Absent';
                    const isOnLeave = status === 'Leave';
                    const isInactive = !student.is_active;

                    return (
                        <div
                            key={student.student_id}
                            className={`p-4 sm:px-8 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 transition-colors ${isInactive ? 'opacity-50 bg-slate-50 grayscale' : 'hover:bg-slate-50/50'}`}
                        >
                            {/* Avatar, Name, ID */}
                            <div className="flex items-center gap-3 sm:gap-4">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-600 hover:text-[#ea580c] transition-colors font-[1000] text-lg sm:text-xl flex items-center justify-center shrink-0 border border-slate-200/50 shadow-inner">
                                    {student.full_name.charAt(0)}
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                                        {student.full_name}
                                    </span>
                                    <span className="text-[10px] sm:text-xs font-bold text-slate-400 mt-0.5 sm:mt-1 tracking-wide">
                                        ID: {student.aava_id || student.student_id.substring(0, 8)}
                                    </span>
                                </div>
                            </div>

                            {/* Action Buttons Group */}
                            <div className={`flex items-center gap-1.5 sm:gap-3 ${isInactive || isOnLeave ? 'pointer-events-none' : ''}`}>
                                {/* Leave Button */}
                                <button
                                    onClick={() => { if (!isOnLeave) showToast('Leaves are automated based on approved requests.', 'warning') }}
                                    className={`flex-1 sm:w-28 px-1 py-2.5 sm:px-2 sm:py-3 rounded-lg sm:rounded-xl text-[9px] sm:text-[11px] font-black uppercase tracking-wider border transition-all duration-200 
                                        ${status === 'Leave'
                                            ? 'bg-amber-50 text-amber-600 border-amber-200 shadow-sm'
                                            : 'bg-slate-50 border-slate-200 text-slate-400 hover:border-amber-200 hover:bg-amber-50'}`}
                                >
                                    Leave
                                </button>

                                {/* Absent Button */}
                                <button
                                    onClick={() => handleStatusChange(student.student_id, 'Absent')}
                                    className={`flex-1 sm:w-28 px-1 py-2.5 sm:px-2 sm:py-3 rounded-lg sm:rounded-xl text-[9px] sm:text-[11px] font-black uppercase tracking-wider border transition-all duration-200 
                                        ${status === 'Absent' && !isOnLeave
                                            ? 'bg-rose-500 text-white border-rose-600 shadow-[0_2px_8px_rgb(244,63,94,0.3)]'
                                            : 'bg-white border-slate-200 text-slate-400 hover:border-rose-200 hover:text-rose-500 shadow-sm'}`}
                                >
                                    Absent
                                </button>

                                {/* Present Button */}
                                <button
                                    onClick={() => handleStatusChange(student.student_id, 'Present')}
                                    className={`flex-1 sm:w-28 px-1 py-2.5 sm:px-2 sm:py-3 rounded-lg sm:rounded-xl text-[9px] sm:text-[11px] font-black uppercase tracking-wider border transition-all duration-200 
                                        ${status === 'Present'
                                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-[0_2px_8px_rgb(16,185,129,0.3)]'
                                            : 'bg-white border-slate-200 text-slate-400 hover:border-emerald-200 hover:text-emerald-500 shadow-sm'}`}
                                >
                                    Present
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
