import { jsPDF } from "jspdf";
import { NeuroReadData } from "../types";

export const generateFullReportPDF = (data: NeuroReadData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  const margin = 20;
  let cursorY = margin;
  const contentWidth = pageWidth - margin * 2;

  // Colors
  const COLOR_PRIMARY = "#FFD700"; // Gold (used visually via RGB)
  const COLOR_BLACK = "#000000";
  const COLOR_GRAY = "#444444";

  // Helper: Check page break
  const checkPageBreak = (heightNeeded: number) => {
    if (cursorY + heightNeeded > pageHeight - margin) {
      doc.addPage();
      cursorY = margin;
      return true;
    }
    return false;
  };

  // Helper: Add Title
  const addSectionTitle = (title: string) => {
    checkPageBreak(20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(200, 150, 0); // Darker Gold for visibility on white
    doc.text(title.toUpperCase(), margin, cursorY);
    cursorY += 2;
    doc.setDrawColor(200, 150, 0);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 10;
    doc.setTextColor(0, 0, 0); // Reset to black
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
  };

  // Helper: Add Text Block
  const addTextBlock = (label: string, text: string, fontSize = 10) => {
    doc.setFontSize(fontSize);
    
    if (label) {
        checkPageBreak(10);
        doc.setFont("helvetica", "bold");
        doc.text(label, margin, cursorY);
        cursorY += 5;
    }

    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(text, contentWidth);
    
    // Check if whole block fits, if not, print line by line
    if (checkPageBreak(lines.length * 5)) {
        // If we broke page, cursorY is reset. Reprint label if needed or just continue.
    }

    lines.forEach((line: string) => {
        if (cursorY > pageHeight - margin) {
            doc.addPage();
            cursorY = margin;
        }
        doc.text(line, margin, cursorY);
        cursorY += 5;
    });
    cursorY += 5; // Spacing after block
  };

  // --- PAGE 1: COVER ---
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pageWidth, pageHeight, "F"); // Black Background

  // Title
  doc.setTextColor(255, 215, 0); // Gold
  doc.setFont("times", "bold");
  doc.setFontSize(30);
  const titleLines = doc.splitTextToSize(data.title.toUpperCase(), contentWidth);
  let titleY = pageHeight / 3;
  doc.text(titleLines, pageWidth / 2, titleY, { align: "center" });

  // Author
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "normal");
  doc.text(`por ${data.author}`, pageWidth / 2, titleY + (titleLines.length * 12) + 10, { align: "center" });

  // Branding
  doc.setTextColor(150, 150, 150);
  doc.setFontSize(12);
  doc.text("RELATÓRIO NEUROLEITURA X", pageWidth / 2, pageHeight - 30, { align: "center" });
  doc.text(new Date().toLocaleDateString('pt-BR'), pageWidth / 2, pageHeight - 20, { align: "center" });

  // --- PAGE 2: CORE ANALYSIS ---
  doc.addPage();
  cursorY = margin;
  doc.setTextColor(0, 0, 0); // Reset text to black for readable pages

  addSectionTitle("Análise Central");

  addTextBlock("Tese Principal:", data.core.thesis, 11);
  addTextBlock("Estrutura Lógica:", data.core.structure);
  
  checkPageBreak(30);
  doc.setFont("helvetica", "bold");
  doc.text("Conceitos Fundamentais:", margin, cursorY);
  cursorY += 6;
  doc.setFont("helvetica", "normal");
  data.core.concepts.forEach(c => {
      doc.text(`• ${c}`, margin + 5, cursorY);
      cursorY += 6;
  });
  cursorY += 6;

  checkPageBreak(30);
  doc.setFont("helvetica", "bold");
  doc.text("Mitos e Erros Comuns:", margin, cursorY);
  cursorY += 6;
  doc.setFont("helvetica", "normal");
  data.core.myths.forEach(m => {
      doc.text(`• ${m}`, margin + 5, cursorY);
      cursorY += 6;
  });

  // --- PAGE 3: SYNTHESIS ---
  doc.addPage();
  cursorY = margin;
  addSectionTitle("Síntese Executiva");

  addTextBlock("Nível Básico:", data.synthesis.basic);
  addTextBlock("Nível Intermediário:", data.synthesis.intermediate);
  addTextBlock("Nível Avançado:", data.synthesis.advanced);

  // --- PAGE 4: DEEP DIVE ---
  doc.addPage();
  cursorY = margin;
  addSectionTitle("Domínio Profundo");

  addTextBlock("Resumo de Alta Performance (5%):", data.output.summaryHighPerformance);
  cursorY += 5;
  addTextBlock("Explicação Feynman (ELI5):", data.output.eli5);
  cursorY += 5;
  addTextBlock("Versão Técnica Premium:", data.output.technicalPremium);

  // --- PAGE 5: INSIGHTS ---
  doc.addPage();
  cursorY = margin;
  addSectionTitle("10 Insights Poderosos");
  
  data.output.insights.forEach((insight, i) => {
      const text = `${i + 1}. ${insight}`;
      const lines = doc.splitTextToSize(text, contentWidth);
      if (checkPageBreak(lines.length * 6)) {
          addSectionTitle("10 Insights Poderosos (Cont.)");
      }
      doc.text(lines, margin, cursorY);
      cursorY += (lines.length * 5) + 3;
  });

  cursorY += 10;
  addSectionTitle("Frases Chave");
  data.output.quotes.forEach((quote, i) => {
      const text = `"${quote}"`;
      const lines = doc.splitTextToSize(text, contentWidth);
      if (checkPageBreak(lines.length * 6)) {}
      doc.setFont("times", "italic");
      doc.text(lines, margin, cursorY);
      doc.setFont("helvetica", "normal");
      cursorY += (lines.length * 5) + 3;
  });

  // --- PAGE 6: ACTION PLAN ---
  doc.addPage();
  cursorY = margin;
  addSectionTitle("Plano de Ação de 7 Dias");

  data.output.actionPlan.forEach(day => {
      checkPageBreak(40);
      doc.setFillColor(240, 240, 240);
      doc.rect(margin, cursorY, contentWidth, 8, "F");
      
      doc.setFont("helvetica", "bold");
      doc.text(`Dia ${day.day}: ${day.focus}`, margin + 2, cursorY + 6);
      cursorY += 12;

      doc.setFont("helvetica", "normal");
      day.actions.forEach(act => {
          const actLines = doc.splitTextToSize(`• ${act}`, contentWidth - 5);
          doc.text(actLines, margin + 5, cursorY);
          cursorY += (actLines.length * 5) + 2;
      });
      cursorY += 5;
  });

  // --- PAGE 7: MEGA MINI BOOK ---
  doc.addPage();
  cursorY = margin;
  addSectionTitle("Mega Mini Book: " + data.output.megaMiniBook.title);
  
  addTextBlock("Introdução:", data.output.megaMiniBook.intro);
  
  data.output.megaMiniBook.chapters.forEach((chapter, i) => {
      checkPageBreak(50);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(`Capítulo ${i+1}: ${chapter.title}`, margin, cursorY);
      cursorY += 7;
      
      addTextBlock("", chapter.content);
      
      // Takeaway
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text(`INSIGHT: ${chapter.keyTakeaway}`, margin, cursorY);
      doc.setTextColor(0, 0, 0);
      cursorY += 10;
  });

  // --- PAGE 8: BUSINESS & BLOG ---
  doc.addPage();
  cursorY = margin;
  addSectionTitle("Estratégia de Receita & Conteúdo");

  doc.setFont("helvetica", "bold");
  doc.text("Produtos Digitais Sugeridos:", margin, cursorY);
  cursorY += 6;
  doc.setFont("helvetica", "normal");
  
  doc.text(`• Mini Curso: ${data.output.monetization.miniCourse.title}`, margin + 5, cursorY); cursorY += 6;
  doc.text(`• Ebook: ${data.output.monetization.ebook.title}`, margin + 5, cursorY); cursorY += 6;
  
  cursorY += 10;
  
  doc.setFont("helvetica", "bold");
  doc.text("Sugestões de Artigos (Blog/SEO):", margin, cursorY);
  cursorY += 6;
  doc.setFont("helvetica", "normal");
  
  data.output.blogStrategy.forEach(post => {
      doc.text(`• ${post.title} (Slug: /${post.slug})`, margin + 5, cursorY);
      cursorY += 6;
  });

  // Footer Numbering
  const pageCount = doc.internal.getNumberOfPages();
  for(let i = 1; i <= pageCount; i++) {
     doc.setPage(i);
     doc.setFontSize(8);
     doc.setTextColor(150, 150, 150);
     doc.text(`Página ${i} de ${pageCount}`, pageWidth - margin, pageHeight - 10, {align: "right"});
  }

  doc.save(`NeuroLeituraX_Relatorio_${data.title.replace(/[^a-z0-9]/gi, '_').substring(0, 15)}.pdf`);
};
