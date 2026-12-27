

// import React, { useState } from 'react';
// import { 
//   UploadCloud, FileText, FileSpreadsheet, 
//   CheckCircle2, AlertCircle, Loader2, X 
// } from 'lucide-react';

// export default function UploadData() {
//   const [dragActive, setDragActive] = useState(false);
//   const [file, setFile] = useState(null);
//   const [uploadState, setUploadState] = useState('idle');
//   const [progress, setProgress] = useState(0);


//   const handleDrag = (e) => {
//     e.preventDefault();
//     e.stopPropagation();
//     if (e.type === "dragenter" || e.type === "dragover") {
//       setDragActive(true);
//     } else if (e.type === "dragleave") {
//       setDragActive(false);
//     }
//   };

//   const handleDrop = (e) => {
//     e.preventDefault();
//     e.stopPropagation();
//     setDragActive(false);
    
//     if (e.dataTransfer.files && e.dataTransfer.files[0]) {
//       handleFile(e.dataTransfer.files[0]);
//     }
//   };

//   const handleChange = (e) => {
//     e.preventDefault();
//     if (e.target.files && e.target.files[0]) {
//       handleFile(e.target.files[0]);
//     }
//   };

//   const handleFile = (selectedFile) => {
//     setFile(selectedFile);
//     setUploadState('idle');
//     setProgress(0);
//   };

//   const clearFile = () => {
//     setFile(null);
//     setUploadState('idle');
//     setProgress(0);
//   };

//   const simulateUpload = () => {
//     setUploadState('uploading');
//     setProgress(0);
    
//     const interval = setInterval(() => {
//       setProgress((prev) => {
//         if (prev >= 100) {
//           clearInterval(interval);
//           setUploadState('success');
//           return 100;
//         }
//         return prev + 5;
//       });
//     }, 100);
//   };

//   return (
//     <div className="max-w-4xl mx-auto space-y-8">
      
//       {/* Header Info */}
//       <div>
//         <h1 className="text-2xl font-semibold text-white tracking-tight">Data Ingestion</h1>
//         <p className="text-stone-400 mt-1">Upload raw bank statements to run them through the ML pipeline.</p>
//       </div>

//       {/* Main Upload Area */}
//       <div className="bg-stone-900/50 backdrop-blur-md rounded-3xl border border-white/5 p-8 shadow-sm">
        
//         {/* The Dropzone */}
//         {!file ? (
//           <div 
//             className={`relative flex flex-col items-center justify-center w-full h-80 rounded-2xl border-2 border-dashed transition-all duration-300
//               ${dragActive 
//                 ? 'border-indigo-500 bg-indigo-500/5 shadow-[inset_0_0_50px_rgba(79,70,229,0.05)]' 
//                 : 'border-stone-700 bg-stone-950/30 hover:border-stone-500 hover:bg-stone-900/60'
//               }`}
//             onDragEnter={handleDrag}
//             onDragLeave={handleDrag}
//             onDragOver={handleDrag}
//             onDrop={handleDrop}
//           >
//             {/* Hidden Input */}
//             <input 
//               type="file" 
//               className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
//               onChange={handleChange}
//               accept=".csv, .pdf"
//             />
            
//             <div className="w-16 h-16 rounded-full bg-stone-800 border border-white/5 flex items-center justify-center mb-6 shadow-md group-hover:scale-110 transition-transform">
//               <UploadCloud size={28} className={dragActive ? "text-indigo-400" : "text-stone-400"} />
//             </div>
            
//             <h3 className="text-lg font-bold text-white mb-2">
//               {dragActive ? "Drop file to upload" : "Click or drag file to this area"}
//             </h3>
//             <p className="text-sm text-stone-500 font-medium mb-6">
//               Support for a single or bulk upload. Strictly CSV or PDF files.
//             </p>
            
//             <div className="flex gap-4">
//               <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 border border-white/5 text-xs font-mono text-stone-300">
//                 <FileSpreadsheet size={14} className="text-emerald-400" /> .CSV
//               </span>
//               <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 border border-white/5 text-xs font-mono text-stone-300">
//                 <FileText size={14} className="text-rose-400" /> .PDF
//               </span>
//             </div>
//           </div>
//         ) : (
          
//           /* Selected File State */
//           <div className="bg-stone-950/50 border border-white/10 rounded-2xl p-6 relative overflow-hidden">
            
//             {/* Background progress bar during upload */}
//             {uploadState === 'uploading' && (
//               <div 
//                 className="absolute top-0 left-0 h-full bg-indigo-500/10 transition-all duration-300"
//                 style={{ width: `${progress}%` }}
//               ></div>
//             )}

//             <div className="flex items-center gap-5 relative z-10">
              
//               {/* File Icon */}
//               <div className="w-14 h-14 rounded-xl bg-stone-800 border border-white/10 flex items-center justify-center shrink-0 shadow-sm">
//                 <FileSpreadsheet size={24} className="text-indigo-400" />
//               </div>
              
//               {/* File Details */}
//               <div className="flex-1 min-w-0">
//                 <div className="flex items-center justify-between mb-1">
//                   <h4 className="text-sm font-bold text-white truncate pr-4">{file.name}</h4>
                  
//                   {uploadState === 'success' && <CheckCircle2 size={18} className="text-teal-400 shrink-0" />}
//                   {uploadState === 'error' && <AlertCircle size={18} className="text-rose-400 shrink-0" />}
//                   {uploadState === 'idle' && (
//                     <button onClick={clearFile} className="p-1 rounded-md text-stone-500 hover:text-white hover:bg-stone-800 transition-colors">
//                       <X size={16} />
//                     </button>
//                   )}
//                 </div>
                
//                 <p className="text-xs text-stone-500 font-mono">
//                   {(file.size / 1024 / 1024).toFixed(2)} MB 
//                   {uploadState === 'uploading' && <span className="text-indigo-400 ml-2">• Uploading {progress}%</span>}
//                   {uploadState === 'success' && <span className="text-teal-400 ml-2">• Pipeline Complete</span>}
//                 </p>

//                 {/* Micro Progress Bar */}
//                 {uploadState === 'uploading' && (
//                   <div className="w-full h-1.5 bg-stone-800 rounded-full mt-3 overflow-hidden border border-white/5">
//                     <div 
//                       className="h-full bg-linear-to-r from-indigo-600 to-indigo-400 rounded-full transition-all duration-200"
//                       style={{ width: `${progress}%` }}
//                     ></div>
//                   </div>
//                 )}
//               </div>
//             </div>

//             {/* Action Buttons */}
//             <div className="mt-6 flex gap-3 relative z-10">
//               {uploadState === 'idle' && (
//                 <button 
//                   onClick={simulateUpload}
//                   className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-colors shadow-[0_0_15px_rgba(79,70,229,0.3)] border border-indigo-500"
//                 >
//                   Run ML Pipeline
//                 </button>
//               )}

//               {uploadState === 'uploading' && (
//                 <button disabled className="px-5 py-2.5 rounded-xl bg-indigo-600/50 text-white/50 text-sm font-bold flex items-center gap-2 cursor-not-allowed">
//                   <Loader2 size={16} className="animate-spin" />
//                   Processing...
//                 </button>
//               )}

//               {uploadState === 'success' && (
//                 <button className="px-5 py-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20 text-sm font-bold hover:bg-teal-500/20 transition-colors">
//                   View Analysis Results
//                 </button>
//               )}

//               {uploadState !== 'uploading' && (
//                 <button 
//                   onClick={clearFile}
//                   className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-sm font-medium border border-white/5 transition-colors"
//                 >
//                   Cancel
//                 </button>
//               )}
//             </div>
            
//           </div>
//         )}
//       </div>

//       {/* Secondary Info Section */}
//       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//         <div className="bg-stone-900/30 border border-white/5 rounded-2xl p-6">
//           <h4 className="text-sm font-bold text-white mb-2">Data Privacy & Security</h4>
//           <p className="text-xs text-stone-500 leading-relaxed">
//             All uploaded statements are processed entirely in memory. Raw data is instantly tokenized and anonymized before entering the Prophet and Isolation Forest models. No PII is permanently stored.
//           </p>
//         </div>
//         <div className="bg-stone-900/30 border border-white/5 rounded-2xl p-6">
//           <h4 className="text-sm font-bold text-white mb-2">Supported Schema</h4>
//           <p className="text-xs text-stone-500 leading-relaxed mb-3">
//             For CSV uploads, ensure your data contains at least a Date, Description, and Amount column. The ML engine will auto-map standard bank export formats.
//           </p>
//           <button className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
//             Download sample template &rarr;
//           </button>
//         </div>
//       </div>

//     </div>
//   );
// }






import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud, FileText, FileSpreadsheet,
  CheckCircle2, AlertCircle, Loader2, X,
  Trash2, ChevronDown, ChevronUp
} from 'lucide-react';
import {
  uploadBankStatement,
  getTransactions,
  getUploads,
  deleteUpload,
  deleteTransaction
} from '../lib/api';
import { useAppStore } from '../store/useAppStore';


export default function UploadData() {
  const navigate = useNavigate()
  const { setUploadResult, setTransactions, setIsProcessing, reset } = useAppStore()

  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [uploadState, setUploadState] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [bankDetected, setBankDetected] = useState(null);
  const [txnCount, setTxnCount] = useState(0);

  // Uploaded statements & transactions management state
  const [uploads, setUploads] = useState([]);
  const [isLoadingUploads, setIsLoadingUploads] = useState(true);
  const [expandedUploadId, setExpandedUploadId] = useState(null);
  const [uploadTxns, setUploadTxns] = useState({});
  const [loadingTxnId, setLoadingTxnId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingUploadId, setDeletingUploadId] = useState(null);
  const [deletingTxnId, setDeletingTxnId] = useState(null);
  const [listError, setListError] = useState('');

  const fetchUploadsList = useCallback(async () => {
    setIsLoadingUploads(true);
    setListError('');
    try {
      const data = await getUploads();
      setUploads(data.uploads || []);
    } catch (err) {
      setListError(err.message || 'Could not load uploaded statements');
    } finally {
      setIsLoadingUploads(false);
    }
  }, []);

  useEffect(() => {
    fetchUploadsList();
  }, [fetchUploadsList]);

  const syncStoreWithUploads = async (remainingUploads) => {
    if (!remainingUploads.length) {
      reset();
      return;
    }
    try {
      const all = [];
      for (const u of remainingUploads) {
        const res = await getTransactions(u.id);
        all.push(...(res.transactions || []));
      }
      setTransactions(all);
    } catch (err) {
      console.error('Failed to sync store after delete:', err);
    }
  };

  const toggleExpandUpload = async (uploadId) => {
    if (expandedUploadId === uploadId) {
      setExpandedUploadId(null);
      return;
    }
    setExpandedUploadId(uploadId);
    if (!uploadTxns[uploadId]) {
      setLoadingTxnId(uploadId);
      try {
        const data = await getTransactions(uploadId);
        setUploadTxns((prev) => ({ ...prev, [uploadId]: data.transactions || [] }));
      } catch (err) {
        setListError(err.message || 'Failed to load transactions');
      } finally {
        setLoadingTxnId(null);
      }
    }
  };

  const handleDeleteUpload = async (uploadId) => {
    setDeletingUploadId(uploadId);
    setListError('');
    try {
      await deleteUpload(uploadId);
      const remaining = uploads.filter((u) => u.id !== uploadId);
      setUploads(remaining);
      setUploadTxns((prev) => {
        const next = { ...prev };
        delete next[uploadId];
        return next;
      });
      if (expandedUploadId === uploadId) setExpandedUploadId(null);
      setConfirmDeleteId(null);
      await syncStoreWithUploads(remaining);
    } catch (err) {
      setListError(err.message || 'Failed to delete statement');
    } finally {
      setDeletingUploadId(null);
    }
  };

  const handleDeleteTransaction = async (uploadId, txnId) => {
    setDeletingTxnId(txnId);
    setListError('');
    try {
      await deleteTransaction(txnId);
      setUploadTxns((prev) => ({
        ...prev,
        [uploadId]: (prev[uploadId] || []).filter((t) => t.id !== txnId),
      }));
      const updatedUploads = uploads.map((u) =>
        u.id === uploadId
          ? { ...u, total_transactions: Math.max(0, (u.total_transactions || 1) - 1) }
          : u
      );
      setUploads(updatedUploads);
      await syncStoreWithUploads(updatedUploads);
    } catch (err) {
      setListError(err.message || 'Failed to delete transaction');
    } finally {
      setDeletingTxnId(null);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  };

  const handleFile = (selectedFile) => {
    setFile(selectedFile);
    setUploadState('idle');
    setProgress(0);
    setErrorMsg('');
    setBankDetected(null);
  };

  const clearFile = () => {
    setFile(null);
    setUploadState('idle');
    setProgress(0);
    setErrorMsg('');
    setBankDetected(null);
  };

  const runPipeline = async () => {
    if (!file) return;
    reset()
    try {
      setUploadState('uploading');
      setIsProcessing(true);

      // Simulate progress while waiting for backend
      let prog = 0
      const interval = setInterval(() => {
        prog += 2
        if (prog <= 85) setProgress(prog)
      }, 100)

      // Call real backend
      const result = await uploadBankStatement(file)

      clearInterval(interval)
      setProgress(95)

      // Refresh uploads list and sync ALL uploaded statements into store
      const allUploadsData = await getUploads();
      const allUploads = allUploadsData.uploads || [];
      setUploads(allUploads);
      setUploadResult(result);
      await syncStoreWithUploads(allUploads);

      setProgress(100)
      setBankDetected(result.bank_detected)
      setTxnCount(result.total_transactions)
      setUploadState('success')
      setIsProcessing(false)

    } catch (err) {
      setUploadState('error')
      setErrorMsg(err.message || 'Something went wrong')
      setIsProcessing(false)
      setProgress(0)
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">Data Ingestion</h1>
        <p className="text-stone-400 mt-1">Upload raw bank statements to run them through the ML pipeline.</p>
      </div>

      {/* Main Upload Area */}
      <div className="bg-stone-900/50 backdrop-blur-md rounded-3xl border border-white/5 p-8 shadow-sm">

        {!file ? (
          <div
            className={`relative flex flex-col items-center justify-center w-full h-80 rounded-2xl border-2 border-dashed transition-all duration-300
              ${dragActive
                ? 'border-indigo-500 bg-indigo-500/5'
                : 'border-stone-700 bg-stone-950/30 hover:border-stone-500 hover:bg-stone-900/60'
              }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              onChange={handleChange}
              accept=".csv, .pdf"
            />
            <div className="w-16 h-16 rounded-full bg-stone-800 border border-white/5 flex items-center justify-center mb-6">
              <UploadCloud size={28} className={dragActive ? "text-indigo-400" : "text-stone-400"} />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              {dragActive ? "Drop file to upload" : "Click or drag file to this area"}
            </h3>
            <p className="text-sm text-stone-500 font-medium mb-6">
              Support for a single or bulk upload. Strictly CSV or PDF files.
            </p>
            <div className="flex gap-4">
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 border border-white/5 text-xs font-mono text-stone-300">
                <FileSpreadsheet size={14} className="text-emerald-400" /> .CSV
              </span>
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 border border-white/5 text-xs font-mono text-stone-300">
                <FileText size={14} className="text-rose-400" /> .PDF
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-stone-950/50 border border-white/10 rounded-2xl p-6 relative overflow-hidden">

            {/* Background progress */}
            {uploadState === 'uploading' && (
              <div
                className="absolute top-0 left-0 h-full bg-indigo-500/10 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            )}

            <div className="flex items-center gap-5 relative z-10">
              <div className="w-14 h-14 rounded-xl bg-stone-800 border border-white/10 flex items-center justify-center shrink-0">
                <FileSpreadsheet size={24} className="text-indigo-400" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-white truncate pr-4">{file.name}</h4>
                  {uploadState === 'success' && <CheckCircle2 size={18} className="text-teal-400 shrink-0" />}
                  {uploadState === 'error' && <AlertCircle size={18} className="text-rose-400 shrink-0" />}
                  {uploadState === 'idle' && (
                    <button onClick={clearFile} className="p-1 rounded-md text-stone-500 hover:text-white hover:bg-stone-800 transition-colors">
                      <X size={16} />
                    </button>
                  )}
                </div>

                <p className="text-xs text-stone-500 font-mono">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                  {uploadState === 'uploading' && <span className="text-indigo-400 ml-2">• Processing {progress}%</span>}
                  {uploadState === 'success' && <span className="text-teal-400 ml-2">• Pipeline Complete</span>}
                  {uploadState === 'error' && <span className="text-rose-400 ml-2">• {errorMsg}</span>}
                </p>

                {uploadState === 'uploading' && (
                  <div className="w-full h-1.5 bg-stone-800 rounded-full mt-3 overflow-hidden border border-white/5">
                    <div
                      className="h-full bg-linear-to-r from-indigo-600 to-indigo-400 rounded-full transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}

                {/* Bank detected badge */}
                {uploadState === 'success' && bankDetected && (
                  <div className="mt-2 flex items-center gap-3">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
                      {bankDetected}
                    </span>
                    <span className="text-xs text-stone-500 font-mono">
                      {txnCount} transactions found
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex gap-3 relative z-10">
              {uploadState === 'idle' && (
                <button
                  onClick={runPipeline}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors border border-indigo-500/40 cursor-pointer"
                >
                  Process Statement
                </button>
              )}

              {uploadState === 'uploading' && (
                <button disabled className="px-5 py-2.5 rounded-xl bg-indigo-600/50 text-white/50 text-sm font-bold flex items-center gap-2 cursor-not-allowed">
                  <Loader2 size={16} className="animate-spin" />
                  Processing...
                </button>
              )}

              {uploadState === 'success' && (
                <button
                  onClick={() => navigate('/dashboard/categories')}
                  className="px-5 py-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20 text-sm font-bold hover:bg-teal-500/20 transition-colors"
                >
                  View Analysis Results →
                </button>
              )}

              {uploadState === 'error' && (
                <button
                  onClick={runPipeline}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-colors"
                >
                  Retry
                </button>
              )}

              {uploadState !== 'uploading' && (
                <button
                  onClick={clearFile}
                  className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-sm font-medium border border-white/5 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Uploaded Statements & Transactions */}
      <div className="bg-stone-900/50 backdrop-blur-md rounded-3xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Uploaded Statements</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Expand a statement to view or delete individual transactions, or remove the entire file.
            </p>
          </div>
          <span className="text-xs font-mono text-stone-500">
            {uploads.length} {uploads.length === 1 ? 'file' : 'files'}
          </span>
        </div>

        {listError && (
          <p className="mx-6 mt-4 text-xs text-rose-400 font-mono bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
            {listError}
          </p>
        )}

        {isLoadingUploads ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-stone-400">
            <Loader2 size={15} className="animate-spin text-indigo-400" />
            <span>Loading uploaded statements...</span>
          </div>
        ) : uploads.length === 0 ? (
          <div className="py-10 text-center text-xs text-stone-500">
            No uploaded statements yet.
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {uploads.map((u) => {
              const isExpanded = expandedUploadId === u.id;
              const txns = uploadTxns[u.id] || [];
              const isConfirming = confirmDeleteId === u.id;
              const isDeleting = deletingUploadId === u.id;
              const uploadDate = u.created_at
                ? new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                : null;

              return (
                <div key={u.id}>
                  <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-stone-800/80 border border-white/5 flex items-center justify-center shrink-0">
                        {u.file_name?.toLowerCase().endsWith('.csv') ? (
                          <FileSpreadsheet size={16} className="text-emerald-400" />
                        ) : (
                          <FileText size={16} className="text-rose-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{u.file_name}</p>
                        <p className="text-xs text-stone-500 font-mono mt-0.5 flex items-center gap-2 flex-wrap">
                          {u.bank_detected && <span className="text-indigo-400">{u.bank_detected}</span>}
                          <span>{u.total_transactions ?? 0} transactions</span>
                          {uploadDate && <span>• {uploadDate}</span>}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleExpandUpload(u.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-800/70 hover:bg-stone-800 text-stone-300 text-xs font-medium border border-white/5 transition-colors cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        <span>{isExpanded ? 'Hide' : 'View'}</span>
                      </button>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleDeleteUpload(u.id)}
                            disabled={isDeleting}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1"
                          >
                            {isDeleting && <Loader2 size={12} className="animate-spin" />}
                            <span>Confirm</span>
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-medium transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(u.id)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-colors cursor-pointer"
                          title="Delete statement"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Transactions Table */}
                  {isExpanded && (
                    <div className="bg-stone-950/50 border-t border-white/5 px-6 py-4">
                      {loadingTxnId === u.id ? (
                        <div className="py-6 flex items-center justify-center gap-2 text-xs text-stone-400">
                          <Loader2 size={14} className="animate-spin text-indigo-400" />
                          <span>Loading transactions...</span>
                        </div>
                      ) : txns.length === 0 ? (
                        <p className="py-4 text-center text-xs text-stone-500">No transactions in this statement.</p>
                      ) : (
                        <div className="max-h-80 overflow-y-auto rounded-xl border border-white/5">
                          <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-stone-900 text-stone-500 uppercase text-[10px] tracking-wider">
                              <tr>
                                <th className="px-4 py-2.5">Date</th>
                                <th className="px-4 py-2.5">Description</th>
                                <th className="px-4 py-2.5">Category</th>
                                <th className="px-4 py-2.5 text-right">Amount</th>
                                <th className="px-3 py-2.5 text-right w-10"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {txns.map((t) => (
                                <tr key={t.id} className="hover:bg-white/[0.02]">
                                  <td className="px-4 py-2.5 font-mono text-stone-400 whitespace-nowrap">{t.date}</td>
                                  <td className="px-4 py-2.5 text-stone-200 max-w-xs truncate">{t.description || t.raw_description}</td>
                                  <td className="px-4 py-2.5 text-stone-400 whitespace-nowrap">{t.category || 'Uncategorized'}</td>
                                  <td className={`px-4 py-2.5 font-mono text-right whitespace-nowrap ${t.type === 'credit' ? 'text-teal-400' : 'text-stone-200'}`}>
                                    {t.type === 'credit' ? '+' : ''}₹{Number(t.amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                  </td>
                                  <td className="px-3 py-2.5 text-right">
                                    <button
                                      onClick={() => handleDeleteTransaction(u.id, t.id)}
                                      disabled={deletingTxnId === t.id}
                                      className="p-1 rounded-md text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-40"
                                      title="Delete transaction"
                                    >
                                      {deletingTxnId === t.id ? (
                                        <Loader2 size={13} className="animate-spin" />
                                      ) : (
                                        <Trash2 size={13} />
                                      )}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-stone-900/30 border border-white/5 rounded-2xl p-6">
          <h4 className="text-sm font-bold text-white mb-2">Data Privacy & Security</h4>
          <p className="text-xs text-stone-500 leading-relaxed">
            Statements are parsed and categorized locally on the server before being saved to your account in Supabase with Row-Level Security (RLS), so only you can access your transactions.
          </p>
        </div>
        <div className="bg-stone-900/30 border border-white/5 rounded-2xl p-6">
          <h4 className="text-sm font-bold text-white mb-2">Supported Schema</h4>
          <p className="text-xs text-stone-500 leading-relaxed">
            For CSV uploads, include at least Date, Description, and Amount columns. Standard Indian bank export formats are mapped automatically.
          </p>
        </div>
      </div>
    </div>
  );
}