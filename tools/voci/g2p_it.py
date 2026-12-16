"""Trascrizione fonetica dell'italiano nello stile IPA di espeak-ng (quanto basta per le voci piper)."""
import re

VOW = 'aeiouàèéìíòóùú'
ACC = {'à': ('a', 1), 'è': ('ɛ', 1), 'é': ('e', 1), 'ì': ('i', 1), 'í': ('i', 1), 'ò': ('ɔ', 1), 'ó': ('o', 1), 'ù': ('u', 1), 'ú': ('u', 1)}
CLITICS = set('il lo la i gli le un uno una di a da in con su per tra fra e o ma se che non mi ti si ci vi ne del dello della dei degli delle al allo alla ai agli alle dal dalla dai nel nella nei sul sulla sui col è'.split())
NUM = {'0': 'zero', '1': 'uno', '2': 'due', '3': 'tre', '4': 'quattro', '5': 'cinque', '6': 'sei', '7': 'sette', '8': 'otto', '9': 'nove', '10': 'dieci', '12': 'dodici', '16': 'sedici', '20': 'venti', '30': 'trenta', '40': 'quaranta', '100': 'cento'}
WORDS = {  # parole straniere, sigle e lettere singole
    'and': 'end', 'or': 'or', 'not': 'not', 'nand': 'nend', 'nor': 'nor', 'xor': 'ics or', 'xnor': 'ics nor',
    'a': 'a', 'b': 'bi', 'c': 'ci', 'd': 'di', 'y': 'ipsilon', 'led': 'led', 'ok': 'okèi', 'vr': 'vu erre', 'lim': 'lim',
    'babbo': 'babbo', 'xmas': 'crìsmas', 'wow': 'uàu', 'psst': 'pss', 'ehi': 'èi', 'oh': 'ò', 'ah': 'à', 'eh': 'è', 'uh': 'ù', 'ih': 'ì',
    'gli': 'gli', 'bastoncino': 'bastoncino', 'zenzero': 'zènzero', 'zucchero': 'zùcchero', 'pizza': 'pizza', 'mezzo': 'mèzzo',
}
VOICED = set('bdgvlmnr')
ACCENTED = dict(x.split(':') for x in '''abbassane:abbàssane afferrala:afférrala aspettano:aspèttano avvicinalo:avvìcinalo carica:càrica chiudilo:chiùdilo costruiscono:costruìscono ditelo:dìtelo eccoci:èccoci entrano:éntrano escono:èscono fabbrica:fàbbrica giocattoli:giocàttoli incartano:incàrtano infilalo:infìlalo lampada:làmpada logica:lògica logiche:lògiche macchina:màcchina macchine:màcchine magica:màgica nevica:névica piccolo:pìccolo pizzico:pìzzico portami:pòrtami prendine:préndine provane:pròvane regola:règola regole:règole scalpitano:scàlpitano seguono:séguono servono:sèrvono spingila:spìngila toccala:tòccala ultima:ùltima valgono:vàlgono viaggiano:viàggiano ragionano:ragiónano scoiattoli:scoiàttoli batteria:batterìa zenzero:zènzero zucchero:zùcchero succedere:succèdere spettacolo:spettàcolo circuito:circùito girala:gìrala chiudila:chiùdila prendila:préndila spingile:spìngile spingilo:spìngilo toccalo:tòccalo prendilo:préndilo mangiala:mangiala'''.split())


def normalize(text):
    t = text.replace('’', "'").replace('…', '. ').replace('→', ', ').replace('—', ', ').replace('–', ', ')
    t = re.sub(r'(?<=\w)\s*=\s*(?=\w)', ' uguale ', t); t = t.replace('=', ' uguale ').replace('+', ' più ')
    t = re.sub(r'[“”"«»()\[\]*#✓✗▶↺🧪💡🎵🗣🔊🚶🧹☰♪]', ' ', t)
    t = re.sub(r'\d+', lambda m: NUM.get(m.group(0), ' '.join(NUM[c] for c in m.group(0))), t)
    return t


def word_ipa(w, letter=False):
    """w in minuscolo; restituisce IPA con accento ˈ"""
    if w in WORDS: w = WORDS[w]
    w = ACCENTED.get(w, w)
    if ' ' in w: return ' '.join(word_ipa(x) for x in w.split())
    if len(w) == 1 and w not in 'aeiouèàòùìé' and not letter: w = {'b': 'bi', 'c': 'ci', 'd': 'di', 'y': 'ipsilon', 'l': 'elle', 'x': 'ics'}.get(w, w)
    s = w; out = []; i = 0; nuclei = []  # nuclei: indici in out delle vocali
    accent_at = None
    def V(k): return k < len(s) and s[k] in VOW
    while i < len(s):
        c = s[i]; n = s[i + 1] if i + 1 < len(s) else ''; n2 = s[i + 2] if i + 2 < len(s) else ''
        if c in ACC:
            v, _ = ACC[c]; accent_at = len(nuclei); nuclei.append(len(out)); out.append(v); i += 1; continue
        if c in 'aeiou':
            # i/u semivocali: "qu", "gu"+vocale, i iniziale davanti a vocale
            if c == 'u' and i > 0 and s[i - 1] in 'qg' and V(i + 1) and out and out[-1] in ('k', 'ɡ'): out.append('w'); i += 1; continue
            if c == 'i' and i == 0 and V(i + 1) and len(s) > 3: out.append('j'); i += 1; continue
            if c == 'u' and i == 0 and n == 'o': out.append('w'); i += 1; continue
            nuclei.append(len(out)); out.append(c); i += 1; continue
        if c == 'h': i += 1; continue
        if c == 'c':
            if n == 'c' and n2 and n2 in 'ei':
                out += ['t', 'tʃ']; i += 2
                if s[i:i + 1] == 'i' and V(i + 1): i += 1
                continue
            if n == 'c': out.append('k'); i += 1; continue
            if n == 'h': out.append('k'); i += 2; continue
            if n and n in 'ei':
                out.append('tʃ'); i += 1
                if s[i:i + 1] == 'i' and V(i + 1): i += 1
                continue
            out.append('k'); i += 1; continue
        if c == 'g':
            if n == 'g' and n2 and n2 in 'ei': out += ['d', 'dʒ']; i += 2
            elif n == 'n': out += ['ɲ', 'ɲ'] if out and out[-1] in VOW + 'aeiouɛɔ' else ['ɲ']; i += 2; continue
            elif n == 'l' and n2 == 'i' and (i + 3 >= len(s) or V(i + 3)):
                out += ['ʎ', 'ʎ'] if out else ['ʎ']; i += 2
                if V(i + 1): i += 1
                continue
            elif n == 'h': out.append('ɡ'); i += 2; continue
            elif n and n in 'ei': out.append('dʒ'); i += 1
            else: out.append('ɡ'); i += 1; continue
            if s[i:i + 1] == 'i' and V(i + 1): i += 1
            continue
        if c == 's':
            if n == 'c' and n2 and n2 in 'ei':
                out.append('ʃ'); i += 2
                if s[i:i + 1] == 'i' and V(i + 1): i += 1
                continue
            if n == 's': out += ['s', 's']; i += 2; continue
            if i > 0 and s[i - 1] in VOW and V(i + 1): out.append('z'); i += 1; continue
            if n in VOICED and n: out.append('z'); i += 1; continue
            out.append('s'); i += 1; continue
        if c == 'z':
            dz = (i == 0)
            if n == 'z': out += ['t', 'ts'] if not dz else ['d', 'dz']; i += 2; continue
            out.append('dz' if dz else 'ts'); i += 1; continue
        if c == 'q': out.append('k'); i += 1; continue
        if c == 'x': out += ['k', 's']; i += 1; continue
        if c == 'j': out.append('j'); i += 1; continue
        if c == 'y': nuclei.append(len(out)); out.append('i'); i += 1; continue
        if c == 'k': out.append('k'); i += 1; continue
        if c == 'w': out.append('w'); i += 1; continue
        if c in 'bdfmnlprtv': out.append(c); i += 1; continue
        i += 1
    # i/u atone davanti a vocale diventano semivocali (vigilia, chiave, buono), tranne mio/via/due...
    V2 = 'aeiouɛɔ'
    for q in list(nuclei):
        if out[q] in 'iu' and (accent_at is None or nuclei.index(q) != accent_at) and q + 1 < len(out) and out[q + 1] in V2:
            nxt_acc = accent_at is not None and nuclei.index(q) + 1 == accent_at
            if len(w) <= 3 and not nxt_acc and not (q > 0 and out[q - 1] in V2): continue
            out[q] = 'j' if out[q] == 'i' else 'w'; idx = nuclei.index(q); nuclei.remove(q)
            if accent_at is not None and accent_at > idx: accent_at -= 1
    if not nuclei: return ''.join(out)
    # accento: vocale accentata, altrimenti penultima sillaba
    k = accent_at if accent_at is not None else (len(nuclei) - 2 if len(nuclei) >= 2 else 0)
    if len(nuclei) == 1 and accent_at is None and w in CLITICS: return ''.join(out)
    vi = nuclei[k]
    # vocali medie accentate: è/ò aperte solo se scritte con l'accento grave
    # inizio della sillaba accentata: risale le consonanti ammesse in attacco
    j = vi
    while j > 0 and out[j - 1] not in 'aeiouɛɔ':
        prev = out[j - 1]
        if j - 2 >= 0 and out[j - 2] == prev: j -= 1; break  # doppia: si divide
        if j < vi and not (prev == 's' or prev == 'z' or out[j] in ('r', 'l', 'w', 'j')): break
        j -= 1
        if prev in ('ɲ', 'ʎ'): break
    # vocale lunga in sillaba aperta accentata (come espeak) se non finale
    long = k == len(nuclei) - 2 and vi + 1 < len(out) and out[vi + 1] not in 'aeiouɛɔ' and (vi + 2 >= len(out) or out[vi + 2] in 'aeiouɛɔjwrl' or out[vi + 1] == 's' and False) and not (vi + 2 < len(out) and out[vi + 2] == out[vi + 1])
    res = out[:j] + ['ˈ'] + out[j:vi + 1] + (['ː'] if long else []) + out[vi + 1:]
    return ''.join(res)


def phonemize(text):
    t = normalize(text)
    t = re.sub(r"\b([A-Za-zÀ-ÿ]+)'(?=[A-Za-zÀ-ÿ])", lambda m: m.group(1) + "ʼ", t)
    toks = re.findall(r"(?:[A-Za-zÀ-ÿ]+ʼ)*[A-Za-zÀ-ÿ]+|[.,!?;:]", t)
    res = []; prev_word = False
    for tok in toks:
        if re.match(r'[.,!?;:]', tok):
            res.append(tok); prev_word = False; continue
        parts = tok.lower().split('ʼ'); pre = ''
        for pp in parts[:-1]: pre += ''.join({'c': 'tʃ', 'l': 'l', 'd': 'd', 'un': 'un', 'all': 'all', 'dell': 'dell', 'nell': 'nell', 'sull': 'sull', 'dall': 'dall', 'quest': 'kwest', 'po': 'pˈɔ', 'anch': 'ank', 's': 's', 'm': 'm', 't': 't', 'v': 'v', 'n': 'n'}.get(pp, word_ipa(pp)))
        p = pre + word_ipa(parts[-1])
        if not p: continue
        res.append((' ' if res else '') + p)
    s = ''.join(res)
    s = re.sub(r'\s+([.,!?;:])', r'\1', s); s = re.sub(r'([.,!?;:])(?=\S)', r'\1 ', s)
    return s.strip()


if __name__ == '__main__':
    import sys
    for line in sys.argv[1:]: print(phonemize(line))
