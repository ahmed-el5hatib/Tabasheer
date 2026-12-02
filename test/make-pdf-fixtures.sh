#!/bin/sh
# Makes /tmp/p-*.pdf for test/run-tests-10.js (needs python3 reportlab and qpdf)
set -e; mkdir -p /tmp/fx; cd /tmp/fx
python3 - <<'PY'
from reportlab.pdfgen import canvas
c=canvas.Canvas('rot.pdf',pagesize=(600,300))
for i in range(2): c.drawString(50,150,'page %d'%i); c.showPage()
c.save()
c=canvas.Canvas('big.pdf',pagesize=(2384,3370)); c.drawString(100,100,'A0'); c.save()
c=canvas.Canvas('base.pdf'); c.drawString(100,100,'hi'); c.save()
open('bad.pdf','wb').write(b'%PDF-1.4\nnot really a pdf\n')
PY
qpdf --rotate=+90 rot.pdf --replace-input
qpdf --allow-weak-crypto --encrypt userpw ownerpw 128 -- base.pdf enc.pdf
for f in rot big base bad enc; do cp $f.pdf /tmp/p-$f.pdf; done
