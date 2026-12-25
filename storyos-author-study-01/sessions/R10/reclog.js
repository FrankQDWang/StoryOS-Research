(() => window.__rec ? window.__rec.log.map(e => `${e.ts.slice(11,23)} ce=${e.ce} len=${e.edLen} ${e.text}`) : 'no recorder')()
