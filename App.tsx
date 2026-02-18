
import React, { useState, useMemo, useRef } from 'react';
import { 
  BrainCircuit, 
  Loader2, BookCheck, Trash2, LayoutDashboard, PlusCircle, 
  FileSpreadsheet, FileDown, Upload, CheckCircle2, Info, FileText, Download
} from 'lucide-react';
import { MatrixData, CognitiveLevel, GeneratedQuestion, SpecMatrixEntry, MatrixRow } from './types';
import { INITIAL_TOPICS, MC_POINTS, TF_ITEM_POINTS, ESSAY_POINTS } from './constants';
import { exportExamToWord, exportSpecMatrixToWord, exportMatrixToExcel, importMatrixFromExcel, exportAnswerKeyToWord } from './utils/exportUtils';
import { GeminiService } from './services/geminiService';
import { TIN_HOC_9_KNTT_CONTENT } from './data/textbookContent';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'matrix' | 'ai'>('matrix');
  const [previewMode, setPreviewMode] = useState<'exam' | 'spec' | 'answer'>('exam');
  const [matrix, setMatrix] = useState<MatrixData>({
    schoolName: "TRƯỜNG THCS ....................",
    examName: "KIỂM TRA ĐỊNH KÌ HỌC KỲ I",
    subject: "TIN HỌC",
    grade: "9",
    year: "2024 - 2025",
    rows: []
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>([]);
  const [specMatrix, setSpecMatrix] = useState<SpecMatrixEntry[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const aiService = useMemo(() => new GeminiService(), []);

  const stats = useMemo(() => {
    const counts = {
      mc: { KNOW: 0, UNDERSTAND: 0, APPLY: 0 },
      tf: { KNOW: 0, UNDERSTAND: 0, APPLY: 0 },
      essay: { KNOW: 0, UNDERSTAND: 0, APPLY: 0 },
      totalByLevel: { KNOW: 0, UNDERSTAND: 0, APPLY: 0 }
    };

    matrix.rows.forEach(r => {
      Object.values(CognitiveLevel).forEach(lvl => {
        counts.mc[lvl] += r.multipleChoice[lvl] || 0;
        counts.tf[lvl] += r.trueFalse[lvl] || 0;
        counts.essay[lvl] += r.essay[lvl] || 0;
        counts.totalByLevel[lvl] += (r.multipleChoice[lvl] || 0) + (r.trueFalse[lvl] || 0) + (r.essay[lvl] || 0);
      });
    });

    const points = {
      know: counts.mc.KNOW * MC_POINTS + counts.tf.KNOW * TF_ITEM_POINTS + counts.essay.KNOW * ESSAY_POINTS,
      understand: counts.mc.UNDERSTAND * MC_POINTS + counts.tf.UNDERSTAND * TF_ITEM_POINTS + counts.essay.UNDERSTAND * ESSAY_POINTS,
      apply: counts.mc.APPLY * MC_POINTS + counts.tf.APPLY * TF_ITEM_POINTS + counts.essay.APPLY * ESSAY_POINTS,
    };

    return { counts, points, totalPoints: points.know + points.understand + points.apply };
  }, [matrix.rows]);

  const groupedRows = useMemo(() => {
    const sorted = [...matrix.rows].sort((a, b) => a.topic.localeCompare(b.topic));
    const result: { row: MatrixRow, isFirstInGroup: boolean, groupSize: number, topicIndex: number }[] = [];
    let currentTopic = "";
    let topicIdx = 0;
    let groupStartIdx = -1;

    sorted.forEach((row) => {
      if (row.topic !== currentTopic) {
        currentTopic = row.topic;
        topicIdx++;
        groupStartIdx = result.length;
        result.push({ row, isFirstInGroup: true, groupSize: 1, topicIndex: topicIdx });
      } else {
        result[groupStartIdx].groupSize++;
        result.push({ row, isFirstInGroup: false, groupSize: 0, topicIndex: topicIdx });
      }
    });
    return result;
  }, [matrix.rows]);

  const updateCell = (id: string, group: 'multipleChoice' | 'trueFalse' | 'essay', level: CognitiveLevel, value: string) => {
    const num = parseInt(value) || 0;
    setMatrix(p => ({ ...p, rows: p.rows.map(r => r.id === id ? { ...r, [group]: { ...r[group], [level]: num } } : r) }));
  };

  const addRow = (topic: string, unit: string) => {
    if (matrix.rows.some(r => r.unit === unit)) return;
    setMatrix(p => ({ ...p, rows: [...p.rows, {
      id: Math.random().toString(36).substr(2, 9),
      topic, unit,
      multipleChoice: { KNOW: 0, UNDERSTAND: 0, APPLY: 0 },
      trueFalse: { KNOW: 0, UNDERSTAND: 0, APPLY: 0 },
      essay: { KNOW: 0, UNDERSTAND: 0, APPLY: 0 }
    }] }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-['Times_New_Roman']">
      <header className="bg-white border-b p-4 flex justify-between items-center shadow-sm sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="bg-blue-700 text-white p-2 rounded shadow-md"><LayoutDashboard size={24} /></div>
          <div>
            <h1 className="text-[16pt] font-bold text-blue-900 uppercase">Hệ thống Ma trận & Sinh đề Tin học 9</h1>
            <p className="text-[9pt] text-slate-500 font-bold uppercase mt-1 italic opacity-70">Ngữ liệu 6 dòng - Đề 31 ý - Mục lục Tin học 9 KNTT</p>
          </div>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-full border border-slate-200">
          <button onClick={() => setActiveTab('matrix')} className={`px-8 py-2.5 rounded-full font-black text-[10pt] uppercase transition-all ${activeTab === 'matrix' ? 'bg-white text-blue-700 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>1. Ma trận</button>
          <button onClick={() => setActiveTab('ai')} className={`px-8 py-2.5 rounded-full font-black text-[10pt] uppercase transition-all ${activeTab === 'ai' ? 'bg-white text-blue-700 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>2. Đề & Đặc tả (AI)</button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-80 bg-white border-r overflow-y-auto p-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50 rounded-2xl border border-slate-200">
            <button onClick={() => fileInputRef.current?.click()} className="bg-white hover:bg-blue-50 text-blue-700 p-3 rounded-xl border border-blue-100 text-[8pt] font-black flex flex-col items-center gap-1 shadow-sm transition-all active:scale-95">
              <Upload size={20}/> NHẬP EXCEL
            </button>
            <input type="file" ref={fileInputRef} onChange={async (e) => {
                const file = e.target.files?.[0];
                if(file) {
                    const rows = await importMatrixFromExcel(file);
                    setMatrix(p => ({...p, rows}));
                    e.target.value = '';
                }
            }} className="hidden" accept=".xlsx, .xls" />
            <button onClick={() => exportMatrixToExcel(matrix, stats)} className="bg-white hover:bg-emerald-50 text-emerald-700 p-3 rounded-xl border border-emerald-100 text-[8pt] font-black flex flex-col items-center gap-1 shadow-sm transition-all active:scale-95">
              <FileSpreadsheet size={20}/> XUẤT EXCEL
            </button>
          </div>

          <h2 className="text-[11pt] font-black text-slate-700 uppercase flex items-center gap-2 border-b pb-2 px-1"><BookCheck size={18} className="text-blue-600" /> Chọn nội dung Tin học 9</h2>
          <div className="space-y-4">
            {INITIAL_TOPICS.map((topic, i) => (
              <div key={i}>
                <div className="text-[8.5pt] font-black text-blue-800 mb-2 bg-blue-50/50 p-2.5 rounded-lg border-l-4 border-blue-600 uppercase shadow-sm leading-tight">{topic.name}</div>
                <div className="flex flex-col gap-1.5 ml-1">
                  {topic.units.map((unit, j) => (
                    <button key={j} onClick={() => addRow(topic.name, unit.name)} className={`text-left text-[10pt] p-2.5 rounded-xl border transition-all flex items-center gap-3 group ${matrix.rows.some(r => r.unit === unit.name) ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed opacity-60' : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-md hover:bg-blue-50/30'}`}>
                      <PlusCircle size={14} className={`shrink-0 ${matrix.rows.some(r => r.unit === unit.name) ? 'text-slate-200' : 'text-blue-500'}`} />
                      <span className="flex-1 leading-tight font-medium">{unit.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-6 bg-[#f8fafc]">
          {activeTab === 'matrix' ? (
            <div className="max-w-[1800px] mx-auto space-y-6">
              <div className="bg-white rounded-xl shadow-xl border border-black overflow-hidden relative">
                <table className="w-full border-collapse border border-black text-[11pt]">
                  <thead className="bg-[#f2f2f2] font-bold uppercase">
                    <tr>
                      <th rowSpan={4} className="border border-black w-10">TT</th>
                      <th rowSpan={4} className="border border-black min-w-[150px]">Chủ đề/Chương</th>
                      <th rowSpan={4} className="border border-black min-w-[200px]">Nội dung/Đơn vị KT</th>
                      <th colSpan={9} className="border border-black py-1">Mức độ đánh giá</th>
                      <th colSpan={3} rowSpan={3} className="border border-black bg-slate-200">Tổng số ý</th>
                      <th rowSpan={4} className="border border-black min-w-[80px]">Tỉ lệ % điểm</th>
                      <th rowSpan={4} className="border border-black w-12 bg-red-50 text-red-600">Xóa</th>
                    </tr>
                    <tr><th colSpan={6} className="border border-black">TNKQ</th><th colSpan={3} rowSpan={2} className="border border-black">Tự luận</th></tr>
                    <tr><th colSpan={3} className="border border-black font-normal italic">Nhiều lựa chọn</th><th colSpan={3} className="border border-black font-normal italic">Đúng - sai (ý)</th></tr>
                    <tr className="bg-slate-50 text-[9pt]">
                      {['MC', 'TF', 'ESSAY', 'TOTAL'].map(type => ['Biết', 'Hiểu', 'VD'].map(lvl => (
                        <th key={`${type}-${lvl}`} className={`border border-black ${type === 'TOTAL' ? 'bg-blue-100/50' : ''}`}>{lvl}</th>
                      ))).flat()}
                    </tr>
                  </thead>
                  <tbody>
                    {groupedRows.map(({ row, isFirstInGroup, groupSize, topicIndex }) => {
                      const rowPoints = (row.multipleChoice.KNOW + row.multipleChoice.UNDERSTAND + row.multipleChoice.APPLY) * MC_POINTS +
                                       (row.trueFalse.KNOW + row.trueFalse.UNDERSTAND + row.trueFalse.APPLY) * TF_ITEM_POINTS +
                                       (row.essay.KNOW + row.essay.UNDERSTAND + row.essay.APPLY) * ESSAY_POINTS;
                      const rowRatio = stats.totalPoints > 0 ? (rowPoints / stats.totalPoints) * 100 : 0;
                      return (
                        <tr key={row.id} className="hover:bg-blue-50/30">
                          {isFirstInGroup && (
                            <><td rowSpan={groupSize} className="border border-black text-center font-bold bg-slate-100/30">{topicIndex}</td>
                              <td rowSpan={groupSize} className="border border-black text-left px-3 font-bold text-blue-900 bg-blue-50/5 leading-snug">{row.topic}</td></>
                          )}
                          <td className="border border-black text-left px-3 font-medium text-slate-800 leading-snug">{row.unit}</td>
                          {['multipleChoice', 'trueFalse', 'essay'].map(g => 
                            Object.values(CognitiveLevel).map(lvl => (
                              <td key={`${g}-${lvl}`} className="border border-black p-0 w-12 h-11">
                                <input className="w-full h-full text-center" type="number" value={(row as any)[g][lvl] || ""} onChange={e => updateCell(row.id, g as any, lvl, e.target.value)} />
                              </td>
                            ))
                          )}
                          <td className="border border-black bg-blue-50/40 font-bold">{(row.multipleChoice.KNOW + row.trueFalse.KNOW + row.essay.KNOW) || ""}</td>
                          <td className="border border-black bg-emerald-50/40 font-bold">{(row.multipleChoice.UNDERSTAND + row.trueFalse.UNDERSTAND + row.essay.UNDERSTAND) || ""}</td>
                          <td className="border border-black bg-amber-50/40 font-bold">{(row.multipleChoice.APPLY + row.trueFalse.APPLY + row.essay.APPLY) || ""}</td>
                          <td className="border border-black font-black text-blue-700 bg-slate-50">{rowRatio.toFixed(1)}%</td>
                          <td className="border border-black text-center"><button onClick={() => setMatrix(p=>({...p, rows: p.rows.filter(r=>r.id!==row.id)}))} className="text-slate-300 hover:text-red-600"><Trash2 size={16}/></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="font-bold bg-slate-100 text-[10pt]">
                    <tr>
                      <td colSpan={3} className="border border-black text-right px-4 py-3 uppercase">Tổng số ý (lệnh hỏi)</td>
                      {['mc', 'tf', 'essay', 'totalByLevel'].map(k => Object.values(CognitiveLevel).map(lvl => (
                        <td key={`${k}-${lvl}`} className={`border border-black ${k==='totalByLevel' ? 'bg-blue-100' : ''}`}>{(stats.counts as any)[k][lvl] || ""}</td>
                      ))).flat()}
                      <td className="border border-black" colSpan={2}></td>
                    </tr>
                    <tr className="bg-slate-200">
                      <td colSpan={3} className="border border-black text-right px-4 py-3 uppercase text-[11pt]">Tổng số điểm</td>
                      <td colSpan={3} className="border border-black font-black">{(stats.counts.mc.KNOW + stats.counts.mc.UNDERSTAND + stats.counts.mc.APPLY) * MC_POINTS || ""}</td>
                      <td colSpan={3} className="border border-black font-black">{(stats.counts.tf.KNOW + stats.counts.tf.UNDERSTAND + stats.counts.tf.APPLY) * TF_ITEM_POINTS || ""}</td>
                      <td colSpan={3} className="border border-black font-black">{(stats.counts.essay.KNOW + stats.counts.essay.UNDERSTAND + stats.counts.essay.APPLY) * ESSAY_POINTS || ""}</td>
                      <td className="border border-black bg-blue-300">{stats.points.know.toFixed(1)}</td>
                      <td className="border border-black bg-emerald-300">{stats.points.understand.toFixed(1)}</td>
                      <td className="border border-black bg-amber-300">{stats.points.apply.toFixed(1)}</td>
                      <td className="border border-black bg-slate-900 text-white font-black" colSpan={2}>{stats.totalPoints.toFixed(1)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="flex justify-center py-10">
                 <button disabled={isGenerating || stats.totalPoints === 0} onClick={async () => {
                    setIsGenerating(true);
                    try {
                      const res = await aiService.generateExam(matrix, TIN_HOC_9_KNTT_CONTENT);
                      const fixedSpec = res.specMatrix.map(spec => {
                         const match = matrix.rows.find(r => r.unit === spec.unit);
                         if (match) {
                            return { ...spec, levels: {
                                KNOW: (match.multipleChoice.KNOW || 0) + (match.trueFalse.KNOW || 0) + (match.essay.KNOW || 0),
                                UNDERSTAND: (match.multipleChoice.UNDERSTAND || 0) + (match.trueFalse.UNDERSTAND || 0) + (match.essay.UNDERSTAND || 0),
                                APPLY: (match.multipleChoice.APPLY || 0) + (match.trueFalse.APPLY || 0) + (match.essay.APPLY || 0),
                            }};
                         }
                         return spec;
                      });
                      setGeneratedQuestions(res.questions);
                      setSpecMatrix(fixedSpec);
                      setActiveTab('ai');
                    } catch(e) { alert("Lỗi AI. Hãy thử lại."); }
                    finally { setIsGenerating(false); }
                 }} className="bg-blue-700 text-white px-20 py-5 rounded-[2rem] font-black text-[20pt] shadow-2xl flex items-center gap-5 hover:scale-105 transition-all">
                    {isGenerating ? <Loader2 className="animate-spin" size={32} /> : <BrainCircuit size={36} />}
                    {isGenerating ? "AI ĐANG SINH ĐỀ..." : "SINH ĐỀ & ĐẶC TẢ CHI TIẾT"}
                 </button>
              </div>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto py-4 space-y-8 font-['Times_New_Roman']">
              <div className="bg-white p-6 border rounded-[2.5rem] shadow-xl sticky top-[80px] z-40 flex flex-col gap-4">
                 <div className="flex bg-slate-100 p-1 rounded-2xl border self-start">
                    {['exam', 'answer', 'spec'].map(mode => (
                      <button key={mode} onClick={() => setPreviewMode(mode as any)} className={`px-8 py-2.5 rounded-xl font-black transition-all ${previewMode === mode ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'}`}>
                        {mode === 'exam' ? '1. ĐỀ THI' : mode === 'answer' ? '2. ĐÁP ÁN' : '3. ĐẶC TẢ'}
                      </button>
                    ))}
                 </div>
                 <div className="grid grid-cols-4 gap-3">
                    <button onClick={() => exportMatrixToExcel(matrix, stats)} className="bg-emerald-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow transition-all"><FileSpreadsheet size={18}/> Ma trận (.xlsx)</button>
                    <button onClick={() => exportSpecMatrixToWord(matrix, specMatrix)} className="bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow transition-all"><FileText size={18}/> Đặc tả (.docx)</button>
                    <button onClick={() => exportExamToWord(matrix, generatedQuestions)} className="bg-slate-800 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow transition-all"><Download size={18}/> Đề thi (.docx)</button>
                    <button onClick={() => exportAnswerKeyToWord(matrix, generatedQuestions)} className="bg-orange-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow transition-all"><CheckCircle2 size={18}/> Đáp án (.docx)</button>
                 </div>
              </div>

              <div className="bg-white p-16 shadow-2xl border rounded-sm leading-relaxed">
                 {previewMode === 'spec' ? (
                   <div className="space-y-8">
                     <div className="text-center font-bold">
                        <h2 className="text-[18pt] uppercase">BẢN ĐẶC TẢ MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ</h2>
                        <p className="italic text-[13pt]">Môn: {matrix.subject} - Khối: {matrix.grade} - Năm học: {matrix.year}</p>
                     </div>
                     <table className="w-full border-collapse border border-black text-[12pt]">
                        <thead className="bg-[#f2f2f2] font-bold">
                            <tr><th className="border border-black p-2 w-12">STT</th><th className="border border-black p-2 w-48">Nội dung / Đơn vị KT</th><th className="border border-black p-2">Yêu cầu cần đạt</th><th className="border border-black p-2 w-14">NB</th><th className="border border-black p-2 w-14">TH</th><th className="border border-black p-2 w-14">VD</th></tr>
                        </thead>
                        <tbody>
                            {specMatrix.map((item, i) => (
                                <tr key={i}>
                                    <td className="border border-black text-center">{i+1}</td>
                                    <td className="border border-black p-2 font-bold text-left bg-slate-50/20">{item.unit}</td>
                                    <td className="border border-black p-3 text-left leading-tight">
                                        <div className="space-y-2">
                                            {item.outcome.split('\n').filter(l=>l.trim()).map((o, idx) => (
                                                <div key={idx} className="flex gap-2"><span>•</span><span>{o.replace(/^[*\-\s]+/, '')}</span></div>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="border border-black text-center font-bold text-blue-700">{item.levels.KNOW || ""}</td>
                                    <td className="border border-black text-center font-bold text-emerald-700">{item.levels.UNDERSTAND || ""}</td>
                                    <td className="border border-black text-center font-bold text-amber-700">{item.levels.APPLY || ""}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="font-bold bg-slate-100 uppercase">
                            <tr>
                                <td colSpan={3} className="border border-black text-right p-3">Tổng số ý (lệnh hỏi)</td>
                                <td className="border border-black text-center text-blue-800">{stats.counts.totalByLevel.KNOW}</td>
                                <td className="border border-black text-center text-emerald-800">{stats.counts.totalByLevel.UNDERSTAND}</td>
                                <td className="border border-black text-center text-amber-800">{stats.counts.totalByLevel.APPLY}</td>
                            </tr>
                            <tr className="bg-slate-900 text-white uppercase">
                                <td colSpan={3} className="border border-black text-right p-3">Tổng cộng (toàn đề)</td>
                                <td colSpan={3} className="border border-black text-center text-[15pt]">
                                   {stats.counts.totalByLevel.KNOW + stats.counts.totalByLevel.UNDERSTAND + stats.counts.totalByLevel.APPLY} Ý (LỆNH HỎI)
                                </td>
                            </tr>
                        </tfoot>
                     </table>
                   </div>
                 ) : previewMode === 'answer' ? (
                    <div className="space-y-10">
                        <h2 className="text-center font-bold text-[18pt] uppercase underline">ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM</h2>
                        <section className="space-y-4">
                            <h3 className="font-bold text-[14pt] uppercase">PHẦN I (3,0đ) - Mỗi câu đúng 0.25đ</h3>
                            <div className="grid grid-cols-6 border border-black">
                                {generatedQuestions.filter(q=>q.type==='MC').map((q,i) => (
                                    <div key={i} className="border border-black p-2 text-center"><div className="font-bold text-slate-400">Câu {i+1}</div><div className="font-bold text-red-600 text-[14pt]">{q.answer}</div></div>
                                ))}
                            </div>
                        </section>
                        <section className="space-y-4">
                            <h3 className="font-bold text-[14pt] uppercase">PHẦN II (4,0đ) - Mỗi ý đúng 0.25đ</h3>
                            <table className="w-full border-collapse border border-black text-center font-bold text-red-600">
                                <thead className="bg-slate-50 text-black"><tr><th className="border border-black p-2">Câu</th><th className="border border-black p-2">Ý a</th><th className="border border-black p-2">Ý b</th><th className="border border-black p-2">Ý c</th><th className="border border-black p-2">Ý d</th></tr></thead>
                                <tbody>
                                    {generatedQuestions.filter(q=>q.type==='TF').map((q,i) => (
                                        <tr key={i}><td className="border border-black p-2 text-black">Câu {i+1}</td>{q.subQuestions?.map((s, idx) => (<td key={idx} className="border border-black p-2">{s.answer ? 'Đ' : 'S'}</td>))}</tr>
                                    ))}
                                </tbody>
                            </table>
                        </section>
                        <section className="space-y-4">
                            <h3 className="font-bold text-[14pt] uppercase">PHẦN III (3,0đ) - Mỗi câu 1.0đ</h3>
                            <div className="space-y-8">
                                {generatedQuestions.filter(q=>q.type==='ESSAY').map((q,i) => (
                                    <div key={i} className="border p-6 bg-slate-50 rounded shadow-sm">
                                        <p className="font-bold text-[14pt] mb-3">Câu {i+1}: {q.content}</p>
                                        <div className="mt-2 p-4 bg-white border border-slate-200 rounded">
                                            <p className="font-bold text-emerald-800 underline mb-2">Đáp án chi tiết:</p>
                                            <div className="whitespace-pre-line italic leading-relaxed">{q.answer}</div>
                                            {q.rubric && <div className="mt-4 pt-3 border-t text-[11pt]"><span className="font-bold text-orange-800 uppercase">Biểu điểm: </span>{q.rubric}</div>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                 ) : (
                    <div className="space-y-10 text-[13pt] leading-normal">
                        <div className="flex justify-between font-bold uppercase text-center">
                            <div className="w-1/3 text-left">
                                <p>{matrix.schoolName || "TÊN TRƯỜNG"}</p>
                                <div className="border-b border-black w-24 mt-1"></div>
                            </div>
                            <div className="w-1/2">
                                <p>ĐỀ KIỂM TRA ĐỊNH KÌ - HỌC KỲ I</p>
                                <p>Môn: {matrix.subject} - Khối {matrix.grade}</p>
                            </div>
                        </div>
                        <section>
                            <h3 className="font-bold uppercase mb-4">PHẦN I. Câu hỏi trắc nghiệm nhiều phương án (3,0 điểm)</h3>
                            {generatedQuestions.filter(q=>q.type==='MC').map((q,i) => (
                                <div key={i} className="mb-4">
                                    <p><span className="font-bold">Câu {i+1}.</span> {q.content}</p>
                                    <div className="grid grid-cols-2 gap-x-8 gap-y-1 ml-6 mt-1">
                                        {q.options?.map((opt, idx) => (
                                            <div key={idx}><span className="font-bold">{String.fromCharCode(65+idx)}.</span> {opt}</div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </section>
                        <section>
                            <h3 className="font-bold uppercase mb-4">PHẦN II. Câu hỏi trắc nghiệm đúng sai (4,0 điểm)</h3>
                            <p className="italic mb-4">Trong mỗi ý a), b), c), d) ở mỗi câu, hãy chọn đúng hoặc sai.</p>
                            {generatedQuestions.filter(q=>q.type==='TF').map((q,i) => (
                                <div key={i} className="mb-10">
                                    <p className="mb-3 font-bold">Câu {i+1}.</p>
                                    <div className="bg-slate-50 p-6 border-l-[6px] border-slate-400 italic mb-4 leading-relaxed whitespace-pre-line shadow-sm text-slate-800">
                                        {q.content}
                                    </div>
                                    <div className="ml-8 space-y-3">
                                        {q.subQuestions?.map((sub, idx) => (
                                            <div key={idx} className="flex gap-4 border-b border-slate-100 pb-1">
                                                <span className="font-bold w-6">{String.fromCharCode(97+idx)})</span>
                                                <span className="flex-1">{sub.text}</span>
                                                <span className="w-24 text-right italic text-slate-300">................</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </section>
                        <section>
                            <h3 className="font-bold uppercase mb-4">PHẦN III. Câu hỏi tự luận (3,0 điểm)</h3>
                            {generatedQuestions.filter(q=>q.type==='ESSAY').map((q,i) => (
                                <div key={i} className="mb-10">
                                    <p><span className="font-bold">Câu {i+1}.</span> {q.content}</p>
                                    <div className="h-40 border-b border-dotted border-slate-400 mt-2"></div>
                                </div>
                            ))}
                        </section>
                        <div className="text-center italic font-bold mt-10">--- HẾT ---</div>
                    </div>
                 )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
