import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Task } from '../types';

export const reportService = {
  generateTaskReport: (tasks: Task[]) => {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(20);
    doc.text('AgriFlow Farm - Task Report', 14, 22);
    
    doc.setFontSize(11);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
    
    const tableData = tasks.map(t => [
      t.title,
      t.status,
      t.priority,
      t.category,
      new Date(t.dueDate).toLocaleDateString()
    ]);
    
    autoTable(doc, {
      startY: 40,
      head: [['Title', 'Status', 'Priority', 'Category', 'Due Date']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [22, 101, 52] } // Emerald-800
    });
    
    doc.save('agriflow-task-report.pdf');
  }
};
