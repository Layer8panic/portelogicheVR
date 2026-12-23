'use strict';
/* =========================================================
   GRAFO LOGICO REATTIVO
   ========================================================= */
const GATE_FN = {
  AND: (a, b) => a && b, OR: (a, b) => a || b, XOR: (a, b) => a !== b, NOT: a => !a,
  NAND: (a, b) => !(a && b), NOR: (a, b) => !(a || b), XNOR: (a, b) => a === b
};
class LogicNode { constructor(id) { this.id = id; this.value = false; this.inputs = []; } evaluate() { return this.value; } }
class InputNode extends LogicNode { constructor(id, v) { super(id); this.value = !!v; this.isInput = true; } tokens() { return [{ t: this.id, v: this.value, isVar: true }]; } }
class GateNode extends LogicNode {
  constructor(id, type, inputs) { super(id); this.type = type; this.inputs = inputs; }
  evaluate() { const v = this.inputs.map(n => n.evaluate()); this.value = this.type === 'NOT' ? !v[0] : GATE_FN[this.type](v[0], v[1]); return this.value; }
  tokens(top) {
    if (this.type === 'NOT') return [{ t: 'NOT ', op: true }, ...this.inputs[0].tokens(false)];
    const body = [...this.inputs[0].tokens(false), { t: ' ' + this.type + ' ', op: true }, ...this.inputs[1].tokens(false)];
    return top ? body : [{ t: '(' }, ...body, { t: ')' }];
  }
}
class SocketNode extends LogicNode {
  constructor(id, inputs) { super(id); this.inputs = inputs; this.chipType = null; this.type = 'SOCKET'; }
  evaluate() { const v = this.inputs.map(n => n.evaluate()); if (!this.chipType) { this.value = false; return false; } this.value = GATE_FN[this.chipType](v[0], v[1]); return this.value; }
  tokens(top) { const body = [...this.inputs[0].tokens(false), this.chipType ? { t: ' ' + this.chipType + ' ', op: true } : { t: ' [ ? ] ', missing: true }, ...this.inputs[1].tokens(false)]; return top ? body : [{ t: '(' }, ...body, { t: ')' }]; }
}
class OutputNode extends LogicNode { constructor(src) { super('Y'); this.src = src; } evaluate() { this.value = this.src.evaluate(); return this.value; } tokens() { return this.src.tokens(true); } }

const GATE_INFO = {
  NOT: 'Inverte il segnale: 0 diventa 1, 1 diventa 0.', AND: 'Dà 1 solo se TUTTI gli ingressi valgono 1.', OR: 'Dà 1 se ALMENO UN ingresso vale 1.',
  XOR: 'OR esclusivo: 1 se gli ingressi sono DIVERSI.', NOR: 'NOT OR: 1 solo se TUTTI gli ingressi sono 0.', XNOR: 'Comparatore: 1 se gli ingressi sono UGUALI.',
  NAND: 'NOT AND: 0 solo se TUTTI gli ingressi sono 1. È la porta "universale".'
};
// un colore per porta, uguale su lavagne, blocchi del laboratorio e cartelli
const GATE_COL = { NOT: 0xff8a3a, AND: 0x3a8aff, OR: 0x22b35e, NAND: 0xa55eea, NOR: 0xe8434f, XOR: 0xe0a800, XNOR: 0x17a589 };
