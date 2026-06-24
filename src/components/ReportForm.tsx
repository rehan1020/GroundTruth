import React, { useState, useRef } from 'react';
import { api } from '../lib/api';
import { useNavigate } from 'react-router-dom';
import { Camera, MapPin, Loader2, Brain } from 'lucide-react';

export function ReportForm() {
    const [image, setImage] = useState<string | null>(null);
    const [description, setDescription] = useState('');
    const [locating, setLocating] = useState(false);
    const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const navigate = useNavigate();

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        setErrorMsg(null);
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setImage(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const getLocation = () => {
        setErrorMsg(null);
        setLocating(true);
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                    setLocating(false);
                },
                () => {
                    // fallback to New Delhi
                    setLocation({ lat: 28.6139, lng: 77.2090 });
                    setLocating(false);
                }
            );
        } else {
            setLocation({ lat: 28.6139, lng: 77.2090 });
            setLocating(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!image || !location) return alert('Photo and location are required.');
        setSubmitting(true);
        setErrorMsg(null);
        try {
            const submitPromise = api.submitReport({
                description,
                mediaUrl: image,
                lat: location.lat,
                lng: location.lng
            });

            // 10 second client-side timeout
            const timeoutPromise = new Promise<{merged: boolean, issue?: any, clusterId?: string}>((_, reject) => {
                setTimeout(() => reject(new Error('TIMEOUT')), 10000);
            });

            const res = await Promise.race([submitPromise, timeoutPromise]);
            
            if (res.merged) {
                alert('Issue matched with existing report! Marked as community verification.');
            } else {
                alert('Issue reported successfully!');
            }
            navigate('/');
        } catch (e: any) {
            console.error(e);
            if (e.message === 'TIMEOUT') {
                setErrorMsg('Request timed out. Please try again.');
            } else {
                setErrorMsg('Failed to submit report. Please try again.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-xl mx-auto p-4 sm:p-6 min-h-full">
            <h2 className="text-xl font-light tracking-widest uppercase text-white mb-6">Report an Issue</h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-xs uppercase tracking-widest font-bold text-indigo-400 mb-2">Evidence Photo</label>
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-800 bg-[#0F0F12] border-dashed rounded-lg hover:border-indigo-500/50 transition-colors">
                        <div className="space-y-1 text-center">
                            {image ? (
                                <img src={image} alt="preview" className="mx-auto h-48 object-cover rounded" />
                            ) : (
                                <Camera className="mx-auto h-12 w-12 text-slate-600" />
                            )}
                            <div className="flex text-sm text-slate-400 justify-center">
                                <label className="relative cursor-pointer rounded-md font-medium text-indigo-400 hover:text-indigo-300 focus-within:outline-none">
                                    <span>Upload a file</span>
                                    <input type="file" className="sr-only" accept="image/*" onChange={handleFile} />
                                </label>
                            </div>
                            <p className="text-[10px] uppercase tracking-widest text-slate-600">PNG, JPG up to 10MB</p>
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-xs uppercase tracking-widest font-bold text-indigo-400 mb-2">Location</label>
                    <div className="flex items-center gap-3">
                        <button type="button" onClick={getLocation} className="inline-flex items-center px-4 py-2 border border-[#1F2937] text-[10px] uppercase tracking-widest font-bold rounded text-slate-300 bg-[#0F0F12] hover:bg-[#1A1A1F] hover:border-slate-600 transition-colors">
                            {locating ? <Loader2 className="w-4 h-4 mr-2 animate-spin text-indigo-400" /> : <MapPin className="w-4 h-4 mr-2 text-indigo-400" />}
                            {location ? 'Update Location' : 'Get Location'}
                        </button>
                        {location && <span className="text-[10px] font-mono text-slate-500">{location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>}
                    </div>
                </div>

                <div>
                    <label className="block text-xs uppercase tracking-widest font-bold text-indigo-400 mb-2">Description (Optional)</label>
                    <textarea 
                        rows={3} 
                        className="w-full bg-[#0F0F12] border border-slate-800 rounded-md p-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50" 
                        placeholder="Add details to help authorities..."
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                    ></textarea>
                </div>

                <div className="bg-indigo-950/20 border border-indigo-500/20 text-indigo-300 p-4 rounded-lg text-sm mb-6 flex gap-3">
                    <Brain className="w-5 h-5 shrink-0 text-indigo-400" />
                    <div>
                        <strong className="block text-xs uppercase tracking-[0.1em] font-bold text-indigo-400 mb-1">AI Analysis Active</strong>
                        <span className="text-xs opacity-80">Submitting will trigger autonomous vision classification and semantic deduplication.</span>
                    </div>
                </div>

                {errorMsg && (
                    <div className="bg-red-950/20 border border-red-500/30 text-red-400 p-3 rounded text-sm text-center mb-4">
                        {errorMsg}
                    </div>
                )}

                <button 
                    type="submit" 
                    disabled={submitting || !image || !location}
                    className="w-full flex justify-center py-3 px-4 rounded shadow-[0_0_15px_rgba(79,70,229,0.2)] text-[10px] uppercase tracking-widest font-bold text-white bg-indigo-600 hover:bg-indigo-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                    {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/> Processing...</> : 'Submit Report'}
                </button>
            </form>
        </div>
    );
}
