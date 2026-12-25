(() => { const ed = document.querySelector('.ProseMirror'); const a = document.activeElement; const s = getSelection();
 const st = document.querySelector('[data-save-state]');
 return { now: new Date().toISOString(), ce: ed && ed.getAttribute('contenteditable'), edLen: ed && ed.innerText.replace(/\s/g,'').length,
  save: st && { text: st.textContent, state: st.dataset.saveState, failure: st.dataset.editorFailure, unsettled: st.dataset.unsettledIntentCount, rev: st.dataset.authoritativeRevisionId, undoFrontier: st.dataset.authorUndoFrontier },
  active: a && (a.tagName + '.' + String(a.className).slice(0,40)), selInEditor: !!(s.anchorNode && ed && ed.contains(s.anchorNode)), selOffset: s.anchorOffset,
  edText: ed && ed.innerText }; })()
