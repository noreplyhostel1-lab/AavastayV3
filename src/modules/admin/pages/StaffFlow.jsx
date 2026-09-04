import React, { useState } from 'react';
import {
    ReactFlow,
    Controls,
    Background,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Plus, X, Loader2, ListFilter, Network } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useStaffFlow } from '../hooks/useStaffFlow';
import { WardenNode, HostelNode } from '../utils/staffFlowComponents';
import { useSubscription } from '../../../context/SubscriptionContext';

const nodeTypes = { warden: WardenNode, hostel: HostelNode };

export default function VisualStaffAssignment() {
    const { userName, logout, hostels: contextHostels } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedHostelId, setSelectedHostelId] = useState('');

    const {
        viewMode, setViewMode,
        wardens, hostels, assignments, loading,
        flowNodes, onNodesChange,
        addingToWarden, setAddingToWarden,
        formHostelId, setFormHostelId,
        formPastAccess, setFormPastAccess,
        isTemporary, setIsTemporary,
        tempEndDate, setTempEndDate,
        isSaving, toastState, setToastState, handleConfirmAssign,
        isConfirmModalOpen, setIsConfirmModalOpen,
        staffToRemove, setStaffToRemove,
        hostelToRemove, setHostelToRemove,
        isRemoving, handleRemoveClick, confirmRemoveAssignment
    } = useStaffFlow();

    // =======================================
    // 1. NORMAL MANAGEMENT VIEW (List Mode)
    // =======================================
    const renderManageList = () => (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">


            {/* Staff Grid Container */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                {wardens.map((w) => {
                    const assignedHostels = assignments.filter(a => a.source === w.id);
                    const isOverloaded = assignedHostels.length > 2;

                    return (
                        <div key={w.id} className={`bg-white rounded-2xl border transition-all duration-300 flex flex-col overflow-hidden relative group hover:-translate-y-1 ${isOverloaded ? 'border-rose-300 shadow-[0_8px_30px_rgb(225,29,72,0.1)]' : 'border-slate-200 shadow-sm hover:shadow-lg'}`}>

                            {/* Decorative Top Accent */}
                            <div className={`h-1.5 w-full ${isOverloaded ? 'bg-rose-500' : 'bg-orange-500'}`} />

                            {/* Staff Header */}
                            <div className="p-5 flex items-center gap-4 bg-slate-50/50 border-b border-slate-100">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg shadow-inner shrink-0 ${isOverloaded ? 'bg-rose-100 text-rose-600' : 'bg-orange-100 text-orange-600'}`}>
                                    {w.initials}
                                </div>
                                <div className="min-w-0 pr-2">
                                    <h3 className="font-extrabold text-slate-800 text-[15px] truncate">{w.name}</h3>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate mt-0.5">{w.role}</p>
                                </div>
                                {isOverloaded && (
                                    <div className="absolute top-4 right-4 animate-pulse">
                                        <div className="w-2.5 h-2.5 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(225,29,72,0.8)]" />
                                    </div>
                                )}
                            </div>

                            {/* Assigned Properties List */}
                            <div className="p-5 flex-1 flex flex-col gap-3">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Allocations</span>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isOverloaded ? 'bg-rose-100 text-rose-600 border border-rose-200' : 'bg-slate-100 text-slate-500'}`}>
                                        {assignedHostels.length} assigned
                                    </span>
                                </div>

                                {assignedHostels.length === 0 ? (
                                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-100 rounded-xl bg-slate-50">
                                        <span className="text-slate-400 text-xs font-semibold">No property allocated</span>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {assignedHostels.map(a => {
                                            const hInfo = hostels.find(h => h.id === a.target);
                                            return (
                                                <div key={a.id} className={`relative bg-white border ${a.is_temporary ? 'border-amber-300 shadow-[0_2px_10px_-4px_rgba(251,191,36,0.3)]' : 'border-slate-200'} p-2.5 rounded-lg hover:shadow-md transition-all flex flex-col group/card shadow-sm`}>
                                                    <div className="flex items-start justify-between">
                                                        <div className="pr-5">
                                                            <span className="font-bold text-[11px] text-slate-700 leading-tight block">{hInfo?.name || `Unknown (${a.target})`}</span>
                                                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                                                {a.is_temporary && a.valid_until && (
                                                                    <span className="bg-amber-100 text-amber-700 text-[8px] sm:text-[9px] font-black uppercase px-1.5 py-0.5 rounded flex items-center gap-1 shadow-sm">
                                                                        <span className="text-[10px] leading-none">⏳</span> {new Date(a.valid_until).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                                    </span>
                                                                )}
                                                                {a.past_access && (
                                                                    <span className="bg-orange-100 text-orange-700 text-[8px] sm:text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-sm">
                                                                        Past Access
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => handleRemoveClick(a.source, a.target)}
                                                            className="absolute top-2.5 right-2 text-slate-300 hover:text-rose-500 bg-white rounded-full p-0.5 opacity-0 group-hover/card:opacity-100 transition-all shadow-sm border border-slate-200 hover:border-rose-200"
                                                        >
                                                            <X size={14} strokeWidth={3} />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Action Footer */}
                            <div className="p-4 bg-slate-50 border-t border-slate-100 mt-auto">
                                {addingToWarden === w.id ? (
                                    <div className="bg-white border-2 border-orange-200 rounded-xl p-3 shadow-inner space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
                                        <select
                                            className="w-full text-xs font-semibold p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                                            value={formHostelId}
                                            onChange={e => setFormHostelId(e.target.value)}
                                        >
                                            <option value="" disabled>-- Select Property --</option>
                                            {hostels.filter(h=> !assignedHostels.map(a => a.target).includes(h.id) && isHostelManaged(h.id)).map(h => (
                                                <option key={h.id} value={h.id}>{h.name}</option>
                                            ))}
                                        </select>

                                        {/* New Assignment Past Access Toggle */}
                                        <div
                                            onClick={() => setFormPastAccess(!formPastAccess)}
                                            className="flex items-center justify-between bg-slate-50 border border-slate-200 p-2 rounded-lg cursor-pointer hover:border-orange-300 transition-all"
                                        >
                                            <div>
                                                <div className="text-[11px] font-bold text-slate-700">Grant Past Access</div>
                                                <div className="text-[9px] font-medium text-slate-400">Can view data prior to joining date</div>
                                            </div>
                                            <div className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors shadow-inner shrink-0 ${formPastAccess ? 'bg-orange-500' : 'bg-slate-300'}`}>
                                                <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${formPastAccess ? 'translate-x-[14px]' : 'translate-x-[2px]'}`} />
                                            </div>
                                        </div>

                                        {/* Temporary Relief Duty Toggle */}
                                        <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg space-y-2">
                                            <div
                                                onClick={() => setIsTemporary(!isTemporary)}
                                                className="flex items-center justify-between cursor-pointer hover:border-orange-300 transition-all"
                                            >
                                                <div>
                                                    <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5"><span className="text-amber-500">⏳</span> Temporary Duty</div>
                                                    <div className="text-[9px] font-medium text-slate-400">Relief duty for a short duration</div>
                                                </div>
                                                <div className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors shadow-inner shrink-0 ${isTemporary ? 'bg-amber-500' : 'bg-slate-300'}`}>
                                                    <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${isTemporary ? 'translate-x-[14px]' : 'translate-x-[2px]'}`} />
                                                </div>
                                            </div>
                                            {isTemporary && (
                                                <input
                                                    type="date"
                                                    value={tempEndDate}
                                                    onChange={(e) => setTempEndDate(e.target.value)}
                                                    className="w-full mt-1 bg-white border border-slate-200 text-slate-700 text-[10px] font-bold rounded p-1.5 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                                                    min={new Date().toISOString().split('T')[0]}
                                                />
                                            )}
                                        </div>

                                        <div className="flex gap-2 pt-1">
                                            <button
                                                onClick={() => handleConfirmAssign(w.id)}
                                                disabled={isSaving}
                                                className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-bold py-2 rounded-lg transition-all shadow-sm shadow-orange-500/25 flex items-center justify-center gap-2"
                                            >
                                                {isSaving ? <Loader2 size={14} className="animate-spin" /> : "Save"}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setAddingToWarden(null);
                                                    setFormHostelId('');
                                                    setFormPastAccess(false);
                                                    setIsTemporary(false);
                                                    setTempEndDate('');
                                                }}
                                                className="flex-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold py-2 rounded-lg transition-colors shadow-sm"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setAddingToWarden(w.id)}
                                        className="w-full py-2.5 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 hover:text-orange-600 hover:border-orange-400 hover:bg-orange-50 transition-all font-extrabold text-xs flex items-center justify-center gap-2 group/btn"
                                    >
                                        <Plus size={16} strokeWidth={3} className="text-slate-400 group-hover/btn:text-orange-500 transition-colors" />
                                        Assign Property
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    // =======================================
    // 2. VIRTUAL MATRIX VIEW (Read Only Graph)
    // =======================================
    const renderVirtualView = () => {
        // Derive Flow Edges from state
        const flowEdges = assignments.map(a => {
            const hasPastAccess = a.past_access;
            const isTemp = a.is_temporary;

            let labelText = null;
            if (hasPastAccess && isTemp) {
                labelText = "TEMP + PAST ACCESS";
            } else if (hasPastAccess) {
                labelText = "PAST ACCESS";
            } else if (isTemp) {
                labelText = "TEMP DUTY";
            }

            return {
                id: a.id,
                source: a.source,
                target: a.target,
                animated: true,
                style: { stroke: isTemp ? '#f59e0b' : '#f97316', strokeWidth: 3 }, // Amber if temp, orange if permanent
                label: labelText,
                labelStyle: { fill: '#ffffff', fontWeight: 800, fontSize: 10, letterSpacing: '0.05em' },
                labelBgStyle: { fill: isTemp ? '#f59e0b' : '#ea580c', fillOpacity: 1, strokeWidth: 0, rx: 6, ry: 6 },
                labelBgPadding: [8, 4],
                interactionWidth: 0 // Disable click
            };
        });

        return (
            <div className="flex-1 w-full bg-slate-50 border-t-4 border-orange-500 relative">
                <ReactFlow
                    nodes={flowNodes}
                    edges={flowEdges}
                    nodeTypes={nodeTypes}
                    onNodesChange={onNodesChange}
                    nodesConnectable={false}
                    elementsSelectable={true}
                    panOnScroll={false}
                    zoomOnScroll={true}
                    zoomOnPinch={true}
                    fitView
                    minZoom={0.1}
                    maxZoom={3}
                    fitViewOptions={{ padding: 0.2 }}
                    className="bg-slate-50 cursor-default"
                >
                    <Background color="#cbd5e1" gap={24} size={2} variant="dots" />
                    <Controls showInteractive={false} className="bg-white border border-slate-200 shadow-md [&>button]:border-slate-100 [&>button]:text-slate-500 hover:[&>button]:bg-slate-50" />
                </ReactFlow>
            </div>
        );
    }

    return (
        <div className="min-h-[100dvh] bg-slate-50 flex">
            <AdminSidebar
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
                onLogout={logout}
            />

            <div className="flex-1 min-w-0 flex flex-col md:ml-[211px] h-[100dvh] overflow-hidden">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                    hostels={contextHostels}
                    selectedHostelId={selectedHostelId}
                    setSelectedHostelId={setSelectedHostelId}
                />

                <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
                    {/* Unified Responsive Top Header */}
                    <div className="bg-white border-b border-slate-200 px-6 md:px-8 py-5 shadow-sm shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 z-20">
                        <div>
                            <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight">
                                Staff & Property Mappings
                            </h1>
                            <p className="text-xs md:text-sm text-slate-500 mt-1 font-medium">
                                Centrally manage who handles which hostel and in what shifts.
                            </p>
                        </div>

                        {/* Segmented Toggle Control */}
                        <div className="relative z-10 w-full md:w-auto bg-slate-100/70 p-1 sm:p-1.5 rounded-full flex items-center shadow-inner border border-slate-200/50">
                            <button
                                onClick={() => setViewMode('list')}
                                className={`flex-1 md:flex-none relative flex items-center justify-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'list'
                                    ? 'text-orange-600 bg-white shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                <ListFilter size={16} /> Manage Records
                            </button>
                            <button
                                onClick={() => setViewMode('visual')}
                                className={`flex-1 md:flex-none relative flex items-center justify-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'visual'
                                    ? 'text-orange-600 bg-white shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                <Network size={16} /> Virtual Flow
                            </button>
                        </div>
                    </div>

                    {/* Dynamic Content Body */}
                    <div className="flex-1 w-full overflow-y-auto bg-slate-50/50 flex flex-col">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center p-20 opacity-50">
                                <Loader2 className="animate-spin text-orange-500 mb-4" size={40} />
                                <p className="font-bold text-slate-500">Loading flow data...</p>
                            </div>
                        ) : viewMode === 'list' ? renderManageList() : renderVirtualView()}
                    </div>
                </div>
            </div>

            <ConfirmationModal
                isOpen={isConfirmModalOpen}
                onClose={() => {
                    setIsConfirmModalOpen(false);
                    setStaffToRemove(null);
                }}
                onConfirm={confirmRemoveAssignment}
                title="Remove Allocation?"
                message="Are you sure you want to remove this staff member from their currently assigned property? This action will revoke their access."
                confirmText="Yes, Remove"
                cancelText="Cancel"
                isLoading={isRemoving}
                isDestructive={true}
            />

            {toastState.show && (
                <Toast
                    message={toastState.message}
                    type={toastState.type}
                    onClose={() => setToastState(prev => ({ ...prev, show: false }))}
                />
            )}
        </div>
    );
}
