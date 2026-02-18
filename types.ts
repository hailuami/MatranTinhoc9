
export enum CognitiveLevel {
  KNOW = 'KNOW',           // Nhận biết
  UNDERSTAND = 'UNDERSTAND', // Thông hiểu
  APPLY = 'APPLY'          // Vận dụng
}

export interface QuestionCount {
  [CognitiveLevel.KNOW]: number;
  [CognitiveLevel.UNDERSTAND]: number;
  [CognitiveLevel.APPLY]: number;
}

export interface MatrixRow {
  id: string;
  topic: string; 
  unit: string;  
  multipleChoice: QuestionCount; 
  trueFalse: QuestionCount;      
  essay: QuestionCount;          
}

export interface MatrixData {
  rows: MatrixRow[];
  schoolName: string;
  examName: string;
  subject: string;
  grade: string;
  year: string;
}

export interface SpecMatrixEntry {
  topic: string;
  unit: string;
  outcome: string; 
  levels: {
    KNOW: number;
    UNDERSTAND: number;
    APPLY: number;
  };
}

export interface GeneratedQuestion {
  id: string;
  type: 'MC' | 'TF' | 'ESSAY';
  level: CognitiveLevel;
  content: string;
  options?: string[]; 
  subQuestions?: { text: string; answer: boolean }[]; 
  answer: string; 
  rubric?: string; 
  unit: string;
}

export interface FullExamData {
  questions: GeneratedQuestion[];
  specMatrix: SpecMatrixEntry[];
}
