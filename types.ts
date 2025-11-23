export type NodeType = 'trigger' | 'message' | 'question' | 'condition' | 'action';

export interface NodeData {
  label: string;
  content: string; // The message text or trigger keyword
  options?: string[]; // For buttons/quick replies
  variable?: string; // For questions (where to save input)
}

export interface Node {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  data: NodeData;
}

export interface Connection {
  id: string;
  source: string;
  target: string;
  label?: string; // e.g. "Yes", "No" for conditions
}

export interface FlowState {
  nodes: Node[];
  connections: Connection[];
}

export enum BotPlatform {
  Messenger = 'Messenger',
  Instagram = 'Instagram',
  WhatsApp = 'WhatsApp',
}