
import React, { useState } from 'react';
import { Revision } from '../types';
import { X, Clock, User as UserIcon, FileText, ChevronRight, ChevronDown } from 'lucide-react';

interface HistoryModalProps {
  revisions: Revision[];
  onClose: () => void;
  title: string;
}

const HistoryModal: React.FC<HistoryModalProps> = ({ revisions, onClose, title }) => {
  const sorted = [...revisions].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-parchment-100 w-full max-w-3xl rounded-sm shadow-2xl border-2 border-parchment-400 flex flex-col max-h-[85vh]">
        <div className="flex justify-between items-center p-4 border-b border-parchment-300 bg-parchment-200">
            <h3 className="font-display font-bold text-xl text-parchment-900 flex items-center gap-2">
                <Clock size={20} /> Archive History
            </h3>
            <button onClick={onClose} className="text-parchment-600 hover:text-red-600">
                <X size={24} />
            </button>
        </div>
        <div className="overflow-y-auto p-4 space-y-3 flex-1 bg-parchment-50">
            {sorted.length === 0 ? (
                <div className="text-center py-12 text-parchment-500 italic">No history records found.</div>
            ) : (
                sorted.map((rev) => (
                    <div key={rev.id} className="bg-white border border-parchment-300 rounded shadow-sm overflow-hidden">
                        <div 
                            className="flex justify-between items-center p-3 cursor-pointer hover:bg-parchment-100"
                            onClick={() => setExpandedId(expandedId === rev.id ? null : rev.id)}
                        >
                            <div className="flex items-center gap-3">
                                {expandedId === rev.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                <div className="text-sm font-bold">{rev.authorName} - {new Date(rev.timestamp).toLocaleString()}</div>
                            </div>
                        </div>
                        {expandedId === rev.id && (
                            <div className="p-4 border-t bg-parchment-50/50 text-sm font-serif whitespace-pre-wrap">
                                {rev.contentSnapshot}
                            </div>
                        )}
                    </div>
                ))
            )}
        </div>
      </div>
    </div>
  );
};

export default HistoryModal;
