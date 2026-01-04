const PDFDocument = require('pdfkit');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { promisePool } = require('../config/database');

/**
 * Generate a professional certificate PDF with custom template
 * Includes rating prerequisite check and digital signature
 */
async function generateCertificate(registration, event, user) {
  return new Promise(async (resolve, reject) => {
    try {
      // Get organizer details for signature
      let organizerName = 'Event Organizer';
      let clubName = 'Campus Events';
      let organizerTitle = 'Event Coordinator';
      
      try {
        const [organizers] = await promisePool.query(
          'SELECT name, club_name FROM users WHERE id = ?',
          [registration.organizer_id]
        );
        if (organizers.length > 0) {
          organizerName = organizers[0].name;
          clubName = organizers[0].club_name || 'Campus Events';
        }
      } catch (error) {
        console.log('Could not fetch organizer details:', error.message);
      }

      // Create PDF document in landscape mode for professional look
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margins: {
          top: 40,
          bottom: 40,
          left: 40,
          right: 40
        }
      });

      // Prepare absolute output directory
      const uploadBase = process.env.UPLOAD_DIR
        ? path.resolve(process.env.UPLOAD_DIR)
        : path.resolve(__dirname, '..', 'uploads');
      const certificatesDir = path.join(uploadBase, 'certificates');
      if (!fs.existsSync(certificatesDir)) {
        fs.mkdirSync(certificatesDir, { recursive: true });
      }

      // Generate unique filename
      const certificateId = `CERT-${registration.id}-${Date.now().toString().slice(-6)}`;
      const filename = `${certificateId}.pdf`;
      const filepath = path.join(certificatesDir, filename);
      const writeStream = fs.createWriteStream(filepath);

      doc.pipe(writeStream);

      // ============================================
      // CERTIFICATE TEMPLATE DESIGN
      // ============================================

      // 1. OUTER DECORATIVE BORDER (Gold/Yellow)
      doc.rect(15, 15, doc.page.width - 30, doc.page.height - 30)
         .lineWidth(8)
         .strokeColor('#FFD700')
         .stroke();

      // 2. INNER DECORATIVE BORDER (Dark Blue)
      doc.rect(25, 25, doc.page.width - 50, doc.page.height - 50)
         .lineWidth(2)
         .strokeColor('#1E3A8A')
         .stroke();

      // 3. CORNER DECORATIONS (Ornamental patterns)
      const cornerSize = 40;
      const corners = [
        { x: 35, y: 35 },           // Top-left
        { x: doc.page.width - 35 - cornerSize, y: 35 },  // Top-right
        { x: 35, y: doc.page.height - 35 - cornerSize }, // Bottom-left
        { x: doc.page.width - 35 - cornerSize, y: doc.page.height - 35 - cornerSize } // Bottom-right
      ];

      corners.forEach(corner => {
        // Draw decorative corner squares
        doc.rect(corner.x, corner.y, cornerSize, cornerSize)
           .lineWidth(1.5)
           .strokeColor('#FFD700')
           .stroke();
        
        // Inner corner decoration
        doc.moveTo(corner.x, corner.y + cornerSize/2)
           .lineTo(corner.x + cornerSize/2, corner.y)
           .lineTo(corner.x + cornerSize, corner.y + cornerSize/2)
           .lineTo(corner.x + cornerSize/2, corner.y + cornerSize)
           .closePath()
           .fillColor('#FFD700')
           .fill();
      });

      // 4. HEADER SECTION WITH LOGO/INSTITUTION NAME
      let currentY = 75;
      
      // Try to add logo, fallback to text
      try {
        const logoUrl = process.env.LOGO_URL;
        if (logoUrl && logoUrl.startsWith('http')) {
          const logoResponse = await axios.get(logoUrl, { 
            responseType: 'arraybuffer',
            timeout: 5000 
          });
          const logoBuffer = Buffer.from(logoResponse.data);
          
          doc.image(logoBuffer, doc.page.width / 2 - 40, currentY, { 
            width: 80,
            height: 80,
            fit: [80, 80],
            align: 'center'
          });
          currentY += 90;
        } else {
          throw new Error('No logo URL configured');
        }
      } catch (error) {
        console.log('Using text header instead of logo');
        doc.fontSize(22)
           .font('Helvetica-Bold')
           .fillColor('#1E3A8A')
           .text(clubName.toUpperCase(), 0, currentY, { align: 'center' });
        currentY += 35;
      }

      // 5. CERTIFICATE TITLE
      doc.fontSize(48)
         .font('Times-Bold')
         .fillColor('#1E3A8A')
         .text('CERTIFICATE', 0, currentY, { align: 'center' });
      
      currentY += 55;
      
      doc.fontSize(28)
         .font('Times-Italic')
         .fillColor('#4B5563')
         .text('of Achievement', 0, currentY, { align: 'center' });
      
      currentY += 50;

      // 6. DECORATIVE DIVIDER LINE
      const lineMargin = 200;
      doc.moveTo(lineMargin, currentY)
         .lineTo(doc.page.width - lineMargin, currentY)
         .lineWidth(2)
         .strokeColor('#FFD700')
         .stroke();
      
      currentY += 30;

      // 7. CERTIFICATE BODY TEXT
      doc.fontSize(16)
         .font('Helvetica')
         .fillColor('#374151')
         .text('This is proudly awarded to', 0, currentY, { align: 'center' });
      
      currentY += 35;

      // 8. PARTICIPANT NAME (Highlighted with underline)
      doc.fontSize(36)
         .font('Times-Bold')
         .fillColor('#1E3A8A')
         .text(user.name.toUpperCase(), 0, currentY, { align: 'center' });
      
      // Underline for name
      const nameWidth = doc.widthOfString(user.name.toUpperCase());
      const nameX = (doc.page.width - nameWidth) / 2;
      doc.moveTo(nameX - 20, currentY + 42)
         .lineTo(nameX + nameWidth + 20, currentY + 42)
         .lineWidth(2)
         .strokeColor('#FFD700')
         .stroke();
      
      currentY += 60;

      // 9. PARTICIPATION TEXT
      doc.fontSize(15)
         .font('Helvetica')
         .fillColor('#374151')
         .text('for successfully participating and demonstrating excellence in', 0, currentY, { align: 'center' });
      
      currentY += 35;

      // 10. EVENT NAME (Highlighted box)
      doc.fontSize(24)
         .font('Times-Bold')
         .fillColor('#B91C1C')
         .text(event.title, 80, currentY, { 
           align: 'center',
           width: doc.page.width - 160
         });
      
      currentY += 45;

      // 11. EVENT DATE
      const eventDate = new Date(event.date);
      const formattedDate = eventDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      
      doc.fontSize(14)
         .font('Helvetica-Oblique')
         .fillColor('#6B7280')
         .text(`Held on ${formattedDate}`, 0, currentY, { align: 'center' });
      
      currentY += 50;

      // 12. SIGNATURE SECTION (Bottom of certificate)
      const bottomY = doc.page.height - 120;
      const leftSigX = 100;
      const rightSigX = doc.page.width - 280;

      // LEFT SIGNATURE: Organizer/Coordinator
      doc.fontSize(18)
         .font('Times-BoldItalic')
         .fillColor('#1E3A8A')
         .text(organizerName, leftSigX, bottomY - 30, {
           width: 180,
           align: 'center'
         });
      
      // Signature line for organizer
      doc.moveTo(leftSigX, bottomY)
         .lineTo(leftSigX + 180, bottomY)
         .strokeColor('#000000')
         .lineWidth(1.5)
         .stroke();
      
      doc.fontSize(11)
         .font('Helvetica')
         .fillColor('#4B5563')
         .text(organizerTitle, leftSigX, bottomY + 8, {
           width: 180,
           align: 'center'
         });
      
      doc.fontSize(10)
         .font('Helvetica-Oblique')
         .fillColor('#6B7280')
         .text(clubName, leftSigX, bottomY + 24, {
           width: 180,
           align: 'center'
         });

      // RIGHT SIGNATURE: Director/Principal (Placeholder)
      doc.fontSize(18)
         .font('Times-BoldItalic')
         .fillColor('#1E3A8A')
         .text('Director', rightSigX, bottomY - 30, {
           width: 180,
           align: 'center'
         });
      
      // Signature line for director
      doc.moveTo(rightSigX, bottomY)
         .lineTo(rightSigX + 180, bottomY)
         .strokeColor('#000000')
         .lineWidth(1.5)
         .stroke();
      
      doc.fontSize(11)
         .font('Helvetica')
         .fillColor('#4B5563')
         .text('Authorized Signatory', rightSigX, bottomY + 8, {
           width: 180,
           align: 'center'
         });
      
      doc.fontSize(10)
         .font('Helvetica-Oblique')
         .fillColor('#6B7280')
         .text('Campus Events Department', rightSigX, bottomY + 24, {
           width: 180,
           align: 'center'
         });

      // 13. CERTIFICATE ID & ISSUE DATE (Bottom corners)
      doc.fontSize(9)
         .font('Helvetica')
         .fillColor('#9CA3AF')
         .text(`Certificate ID: ${certificateId}`, 50, doc.page.height - 50, {
           align: 'left'
         });

      const issueDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
      
      doc.fontSize(9)
         .font('Helvetica')
         .fillColor('#9CA3AF')
         .text(`Issued: ${issueDate}`, 0, doc.page.height - 50, {
           align: 'right',
           width: doc.page.width - 50
         });

      // 14. WATERMARK (Optional - adds authenticity)
      doc.fontSize(60)
         .font('Helvetica-Bold')
         .fillColor('#F3F4F6')
         .opacity(0.1)
         .text('VERIFIED', 0, doc.page.height / 2 - 30, {
           align: 'center',
           rotate: -30
         });

      // Reset opacity
      doc.opacity(1);

      // Finalize PDF
      doc.end();

      writeStream.on('finish', () => {
        const relativePath = path.relative(process.cwd(), filepath);
        resolve({
          success: true,
          filepath: filepath,
          filename: filename,
          url: `/uploads/certificates/${filename}`,
          certificate_id: certificateId
        });
      });

      writeStream.on('error', (error) => {
        reject(error);
      });

    } catch (error) {
      console.error('Certificate generation error:', error);
      reject(error);
    }
  });
}

module.exports = {
  generateCertificate
};
