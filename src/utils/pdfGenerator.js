/**
 * Generates a valid, standards-compliant minimal multi-line PDF Blob in the browser
 * so that resource previews and downloads work out-of-the-box without external CDN dependencies.
 */
function escapePdfText(text = '') {
  return String(text)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapText(text = '', maxChars = 78) {
  const words = String(text).split(/\s+/)
  const lines = []
  let current = ''
  for (const word of words) {
    if (!current) {
      current = word
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

export function generateResourcePdfBlob(resource) {
  const title = resource?.title || 'EduSphere Study Resource'
  const subject = resource?.subject || 'General Studies'
  const meta = `${resource?.course || 'B.Tech'} | ${resource?.branch || 'CSE'} | ${resource?.semester || 'Semester 4'} | Format: ${resource?.format || 'PDF'}`
  const uploader = `Uploaded by: ${resource?.uploadedBy || 'EduSphere Faculty'} on ${resource?.uploadDate || '2026-10-15'}`

  const sections = resource?.outline || [
    '1. Core Concepts & Theoretical Foundations',
    '2. Key Definitions, Theorems, and Formulas',
    '3. Worked Examples and Step-by-Step Derivations',
    '4. Exam-Oriented Revision Checklist & Practice Prompts',
  ]

  const summaryLines = wrapText(
    resource?.summaryText ||
      resource?.description ||
      'Structured academic study notes curated for focused exam preparation and conceptual mastery on EduSphere.',
    80
  )

  const contentLines = [
    { text: 'EDUSPHERE - LEARN WITHOUT LIMITS', size: 10, bold: true, gap: 18 },
    { text: title, size: 17, bold: true, gap: 22 },
    { text: `${subject}  |  ${resource?.category || 'Study Material'}`, size: 11, bold: true, gap: 16 },
    { text: meta, size: 9.5, bold: false, gap: 14 },
    { text: uploader, size: 9.5, bold: false, gap: 22 },
    { text: 'OVERVIEW & LEARNING OUTCOMES', size: 11.5, bold: true, gap: 16 },
    ...summaryLines.map((l) => ({ text: l, size: 10, bold: false, gap: 14 })),
    { text: '', size: 10, bold: false, gap: 10 },
    { text: 'STRUCTURED MODULE OUTLINE', size: 11.5, bold: true, gap: 16 },
    ...sections.flatMap((sec) =>
      wrapText(sec, 78).map((line) => ({ text: `  * ${line}`, size: 10, bold: false, gap: 14 }))
    ),
    { text: '', size: 10, bold: false, gap: 12 },
    { text: 'KEY REVISION NOTES', size: 11.5, bold: true, gap: 16 },
    ...wrapText(
      resource?.previewContent ||
        'Focus on understanding underlying principles before memorizing formulas. Practice previous year university problems under timed conditions and review edge cases highlighted in lab sessions.',
      80
    ).map((l) => ({ text: l, size: 10, bold: false, gap: 14 })),
  ]

  let streamOps = 'BT\n'
  let y = 760
  for (const item of contentLines) {
    if (y < 60) break
    const font = item.bold ? '/F2' : '/F1'
    streamOps += `${font} ${item.size} Tf\n1 0 0 1 54 ${y} Tm\n(${escapePdfText(item.text)}) Tj\n`
    y -= item.gap
  }
  streamOps += 'ET'

  const objects = []
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n')
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n'
  )
  objects.push(
    `4 0 obj\n<< /Length ${streamOps.length} >>\nstream\n${streamOps}\nendstream\nendobj\n`
  )
  objects.push(
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  )
  objects.push(
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n'
  )

  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }

  const xrefOffset = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`

  return new Blob([pdf], { type: 'application/pdf' })
}

export function triggerResourceDownload(resource) {
  const blob = generateResourcePdfBlob(resource)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const safeName = (resource?.title || 'edusphere-resource')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  a.href = url
  a.download = `${safeName}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
