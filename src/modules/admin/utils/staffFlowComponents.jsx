import React from 'react';
import { Handle, Position, useHandleConnections } from '@xyflow/react';
import { ShieldCheck, Building, MapPin } from 'lucide-react';

export const WardenNode = ({ data, id }) => {
    const connections = useHandleConnections({ type: 'source' });
    const isOverloaded = connections.length > 2;

    return (
        <div className={`flex items-center p-3 border rounded-2xl shadow-lg w-64 transition-all ${isOverloaded ? 'bg-rose-50 border-rose-500 shadow-rose-200 animate-pulse' : 'bg-white border-slate-200 hover:border-orange-500 hover:shadow-orange-100'}`}>
            <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${isOverloaded ? 'bg-rose-200 text-rose-700' : 'bg-orange-100 text-orange-600'}`}>
                {data.initials}
            </div>
            <div className="ml-4 flex-1">
                <div className="flex justify-between items-start">
                    <h3 className={`text-sm font-bold ${isOverloaded ? 'text-rose-900' : 'text-slate-800'}`}>{data.name}</h3>
                    {isOverloaded && <span className="text-[9px] bg-rose-500 text-white font-bold px-1.5 py-0.5 rounded uppercase">Overloaded</span>}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 text-slate-500">
                    <ShieldCheck size={14} className={isOverloaded ? 'text-rose-500' : 'text-orange-500'} />
                    <span className="text-xs font-semibold">{data.role}</span>
                    <span className="ml-auto text-[10px] font-bold bg-slate-100 px-1.5 rounded text-slate-500">{connections.length} Assign</span>
                </div>
            </div>
            <Handle
                type="source"
                position={Position.Right}
                className={`w-6 h-6 -right-3 border-[3px] border-white rounded-full shadow-lg ${isOverloaded ? 'bg-rose-500' : 'bg-orange-500'} !cursor-default`}
            />
        </div>
    );
};

export const HostelNode = ({ data }) => {
    return (
        <div className="flex flex-col p-4 bg-white border border-slate-200 rounded-2xl shadow-lg w-60 group relative">
            <Handle
                type="target"
                position={Position.Left}
                className="w-6 h-6 -left-3 bg-white border-[3px] border-slate-300 rounded-full shadow-md z-50 flex items-center justify-center !cursor-default"
            />
            <div className="flex items-center justify-between mb-3 relative z-10">
                <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-500">
                    <Building size={20} />
                </div>
                <span className="px-2.5 py-1 text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 rounded-full uppercase tracking-wider">
                    {data.type}
                </span>
            </div>
            {data.capacity > 100 && data.assignedCount <= 1 && (
                <div className="absolute -top-3 -right-3 bg-rose-500 text-white text-[9px] font-bold px-2 py-1 rounded shadow-md border-2 border-white z-50 animate-bounce cursor-help" title="Capacity > 100 with only 1 or less staff assigned!">
                    ⚠️ UNDERSTAFFED
                </div>
            )}
            <h3 className="text-md font-bold text-slate-800 mb-1 relative z-10">{data.name}</h3>
            <div className="flex items-center gap-1.5 text-slate-500 relative z-10">
                <MapPin size={12} />
                <span className="text-xs">{data.location}</span>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs relative z-10">
                <span className="text-slate-500 font-medium">Live Occupancy</span>
                <span className="font-bold text-orange-600">{data.occupied_seats || 0} / {data.capacity} Beds</span>
            </div>
            <div className="mt-2 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden relative z-10">
                <div
                    className={`h-full rounded-full shadow-sm ${((data.occupied_seats || 0) / (data.capacity || 1)) > 0.9 ? 'bg-rose-500' : 'bg-orange-500'}`}
                    style={{ width: `${Math.min(((data.occupied_seats || 0) / (data.capacity || 1)) * 100, 100)}%` }}
                ></div>
            </div>
        </div>
    );
};
