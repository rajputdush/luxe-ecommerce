import React, { useState, useEffect } from 'react';
import { HelpCircle, Search, ThumbsUp, MessageSquare, Plus, CheckCircle, ShieldCheck, Sparkles, X } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function ProductQA({ productId, productName }) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAskModal, setShowAskModal] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [submittingQ, setSubmittingQ] = useState(false);

  // Answering state
  const [activeAnsweringId, setActiveAnsweringId] = useState(null);
  const [answerInput, setAnswerInput] = useState('');
  const [submittingA, setSubmittingA] = useState(false);

  useEffect(() => {
    if (!productId) return;
    loadQA();
  }, [productId]);

  const loadQA = async (searchQuery = '') => {
    try {
      setLoading(true);
      const url = `/qa/product/${productId}${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ''}`;
      const res = await api.get(url);
      setQuestions(res.data || []);
    } catch (err) {
      console.error('Failed to load Q&A:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadQA(search);
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please log in to ask a question');
      return;
    }
    if (!questionInput.trim()) {
      toast.error('Please enter your question');
      return;
    }

    setSubmittingQ(true);
    try {
      const res = await api.post(`/qa/product/${productId}`, {
        question: questionInput.trim(),
      });
      if (res.data.success) {
        toast.success('Question submitted! Verified sellers & clients will respond.');
        setQuestionInput('');
        setShowAskModal(false);
        loadQA();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit question.');
    } finally {
      setSubmittingQ(false);
    }
  };

  const handlePostAnswer = async (questionId) => {
    if (!user) {
      toast.error('Please log in to post an answer');
      return;
    }
    if (!answerInput.trim()) {
      toast.error('Answer cannot be empty');
      return;
    }

    setSubmittingA(true);
    try {
      const res = await api.post(`/qa/question/${questionId}/answer`, {
        answer: answerInput.trim(),
      });
      if (res.data.success) {
        toast.success('Thank you! Your answer has been published.');
        setAnswerInput('');
        setActiveAnsweringId(null);
        loadQA();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to post answer.');
    } finally {
      setSubmittingA(false);
    }
  };

  const handleUpvote = async (type, id) => {
    if (!user) {
      toast.error('Please log in to upvote');
      return;
    }
    try {
      await api.post(`/qa/${type}/${id}/upvote`);
      toast.success('Vote recorded!');
      loadQA(search);
    } catch {
      toast.error('Failed to register upvote');
    }
  };

  return (
    <section id="product-qa" className="border-t border-noir-800 pt-16 mb-20">
      
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-mono tracking-[0.25em] uppercase text-gold-500 block mb-1">
            Community Knowledge Base
          </span>
          <h2 className="section-title flex items-center gap-2">
            Questions & Answers <HelpCircle size={22} className="text-gold-400" />
          </h2>
          <p className="text-xs text-noir-400 font-sans mt-1">
            Real questions answered by verified luxury ateliers and clients who own this item.
          </p>
        </div>

        <button
          onClick={() => setShowAskModal(true)}
          className="btn-gold px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 shadow"
        >
          <Plus size={14} /> Ask a Question
        </button>
      </div>

      {/* Search Q&A Bar (Amazon Signature) */}
      <form onSubmit={handleSearchSubmit} className="relative max-w-xl mb-8">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!e.target.value) loadQA('');
          }}
          placeholder="Have a question? Search answers, Q&A..."
          className="w-full bg-noir-950 border border-noir-700 pl-10 pr-24 py-2.5 text-xs font-mono text-noir-100 placeholder-noir-500 focus:border-gold-500 focus:outline-none rounded"
        />
        <Search size={15} className="absolute left-3.5 top-3 text-noir-500" />
        <button
          type="submit"
          className="absolute right-1.5 top-1.5 px-3 py-1 bg-noir-800 hover:bg-noir-700 text-gold-400 font-mono text-[11px] font-bold uppercase rounded transition-colors"
        >
          Search
        </button>
      </form>

      {/* Questions List */}
      {loading ? (
        <div className="py-8 text-center text-xs font-mono text-noir-500">
          Loading verified questions & answers...
        </div>
      ) : questions.length === 0 ? (
        <div className="p-8 bg-noir-950/60 border border-noir-800 rounded text-center max-w-xl mx-auto">
          <HelpCircle size={32} className="text-noir-600 mx-auto mb-2" />
          <p className="text-sm font-serif text-noir-200 mb-1">No questions found</p>
          <p className="text-xs text-noir-500 mb-4">
            {search ? `No questions matched "${search}".` : 'Be the first to ask about dimensions, materials, or warranty.'}
          </p>
          <button
            onClick={() => setShowAskModal(true)}
            className="btn-secondary text-xs px-4 py-1.5 font-mono"
          >
            Ask the First Question
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {questions.map((q) => (
            <div
              key={q.id}
              className="p-5 bg-noir-950/80 border border-noir-800/80 rounded-lg space-y-4 hover:border-noir-700 transition-colors"
            >
              {/* Question Row */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded bg-gold-500/10 text-gold-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    Q
                  </span>
                  <div>
                    <h3 className="text-sm font-sans font-semibold text-noir-100 leading-snug">
                      {q.question}
                    </h3>
                    <p className="text-[10px] font-mono text-noir-500 mt-1">
                      Asked by <span className="text-noir-400">{q.user?.name || 'Verified Client'}</span> • {new Date(q.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleUpvote('question', q.id)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-noir-900 hover:bg-noir-800 border border-noir-800 rounded text-[11px] font-mono text-noir-400 hover:text-gold-400 transition-colors"
                    title="Helpful question"
                  >
                    <ThumbsUp size={12} />
                    <span>{q.upvotes || 0}</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveAnsweringId(activeAnsweringId === q.id ? null : q.id);
                      setAnswerInput('');
                    }}
                    className="px-2.5 py-1 bg-noir-900 hover:bg-noir-800 border border-noir-800 rounded text-[11px] font-mono text-gold-400 transition-colors flex items-center gap-1"
                  >
                    <MessageSquare size={12} /> Answer
                  </button>
                </div>
              </div>

              {/* Inline Answer Composer */}
              {activeAnsweringId === q.id && (
                <div className="p-4 bg-noir-900 border border-gold-500/40 rounded space-y-2.5 ml-9">
                  <p className="text-xs font-mono font-bold text-noir-200">
                    Your Answer to this Question:
                  </p>
                  <textarea
                    rows={3}
                    value={answerInput}
                    onChange={(e) => setAnswerInput(e.target.value)}
                    placeholder="Provide specific details about specs, fit, materials..."
                    className="w-full bg-noir-950 border border-noir-700 p-2.5 text-xs text-noir-100 font-sans focus:border-gold-500 focus:outline-none rounded"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveAnsweringId(null)}
                      className="px-3 py-1 text-xs font-mono text-noir-400 hover:text-noir-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submittingA}
                      onClick={() => handlePostAnswer(q.id)}
                      className="btn-gold px-3.5 py-1 text-xs font-mono font-bold uppercase"
                    >
                      {submittingA ? 'Publishing...' : 'Submit Answer'}
                    </button>
                  </div>
                </div>
              )}

              {/* Answers List */}
              {q.answers && q.answers.length > 0 ? (
                <div className="space-y-3 pt-2 border-t border-noir-800/60 ml-9">
                  {q.answers.map((ans) => (
                    <div key={ans.id} className="text-xs space-y-1.5">
                      <div className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded bg-emerald-500/10 text-emerald-400 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          A
                        </span>
                        <div className="flex-1">
                          <p className="text-noir-200 leading-relaxed font-sans">{ans.answer}</p>
                          
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-mono">
                            {ans.authorRole === 'VERIFIED_MERCHANT' ? (
                              <span className="inline-flex items-center gap-1 text-gold-400 font-bold bg-gold-500/10 border border-gold-500/20 px-2 py-0.2 rounded-sm">
                                <ShieldCheck size={11} className="text-gold-400" />
                                {ans.merchant?.businessName || 'Verified Merchant Store'} (Seller)
                              </span>
                            ) : ans.authorRole === 'VERIFIED_BUYER' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.2 rounded-sm">
                                <CheckCircle size={11} /> Verified Purchaser
                              </span>
                            ) : (
                              <span className="text-noir-500">
                                By {ans.user?.name || 'Client'}
                              </span>
                            )}

                            <span className="text-noir-600">•</span>
                            <span className="text-noir-500">
                              {new Date(ans.createdAt).toLocaleDateString()}
                            </span>

                            <button
                              onClick={() => handleUpvote('answer', ans.id)}
                              className="ml-auto text-noir-500 hover:text-gold-400 flex items-center gap-1 transition-colors"
                            >
                              <ThumbsUp size={11} /> Helpful ({ans.upvotes || 0})
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs font-mono text-noir-500 ml-9">
                  No answers yet. Be the first to provide helpful details!
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Ask Question Modal */}
      {showAskModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAskModal(false);
          }}
        >
          <div className="relative w-full max-w-lg bg-noir-900 border border-noir-700 rounded-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-serif font-bold text-noir-100 flex items-center gap-2">
                Ask a Question <HelpCircle size={18} className="text-gold-400" />
              </h3>
              <button
                onClick={() => setShowAskModal(false)}
                className="p-1 text-noir-400 hover:text-noir-100"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-noir-400 font-sans mb-4">
              Your question about <strong className="text-noir-200">{productName}</strong> will be shared with verified sellers and clients who have purchased this model.
            </p>

            <form onSubmit={handleAskQuestion} className="space-y-4">
              <textarea
                rows={4}
                required
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder="e.g. What is the exact weight? Is the power adapter dual-voltage 110-240V?"
                className="w-full bg-noir-950 border border-noir-700 p-3 text-xs text-noir-100 placeholder-noir-500 focus:border-gold-500 focus:outline-none rounded"
                autoFocus
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAskModal(false)}
                  className="px-4 py-2 text-xs font-mono text-noir-400 hover:text-noir-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQ}
                  className="btn-gold px-5 py-2 text-xs font-mono font-bold uppercase tracking-wider"
                >
                  {submittingQ ? 'Posting...' : 'Submit Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
