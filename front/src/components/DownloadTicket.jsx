import { Download } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import html2canvas from 'html2canvas'; // Import html2canvas
import { jsPDF } from 'jspdf'; // Import jsPDF

// Import the CSS file for styling - RENAMED IMPORT
import './DownloadTicket.css';

const DownloadTicket = () => {
  const [searchParams] = useSearchParams();
  const pnr_number = searchParams.get('pnr_number'); // Get PNR from URL for fetching
  const [ticketData, setTicketData] = useState(null); // State to store the full ticket object from backend
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const ticketContentRef = useRef(null); // Ref for the content to be converted to PDF

  useEffect(() => {
    const fetchTicketDetails = async () => {
      if (!pnr_number) {
        setError('PNR Number is missing from the URL.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        // Assuming your backend is running on process.env.REACT_APP_BACKEND_URL
        // and the endpoint is /service/ticket-details/:pnr_number
        const token = localStorage.getItem('token'); // Get token for authentication
        const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/service/ticket-details/${pnr_number}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setTicketData(response.data); // Set the full ticket object
      } catch (err) {
        console.error('Error fetching ticket details:', err);
        setError('Failed to load ticket details. Please try again.');
        // If 404, maybe ticket not found or unauthorized
        if (err.response && err.response.status === 404) {
          setError('Ticket not found or you are not authorized to view it.');
        } else if (err.response && err.response.status === 401) {
            setError('Unauthorized. Please log in again.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchTicketDetails();
  }, [pnr_number]); // Depend on pnr_number

  // Helper function to parse "English,বাংলা" strings
  const parseCombinedString = (str) => {
    if (typeof str !== 'string' || !str.includes(',')) {
      // If it's not a string or doesn't contain a comma, treat it as English only
      return { en: str || '', bn: '' }; // Ensure it's a string, not null/undefined
    }
    const parts = str.split(',');
    return { en: parts[0].trim(), bn: parts.slice(1).join(',').trim() };
  };

  const generatePdf = async () => {
    if (!ticketContentRef.current) {
      console.error("Ticket content reference not found for PDF generation.");
      return;
    }

    // Temporarily hide the download button to prevent it from appearing in the PDF
    const downloadButton = document.getElementById('download-ticket-btn');
    const originalDisplay = downloadButton ? downloadButton.style.display : '';
    if (downloadButton) {
      downloadButton.style.display = 'none';
    }

    try {
      const canvas = await html2canvas(ticketContentRef.current, {
        scale: 2, // Increase scale for better resolution
        useCORS: true, // Important if you're loading images from other origins (e.g., QR code)
        logging: true,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4'); // Portrait, millimeters, A4 size

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // Add image to PDF, potentially splitting across multiple pages
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`ticket-${pnr_number || 'download'}.pdf`);
    } catch (err) {
      console.error("Error generating PDF:", err);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      // Restore the download button's display style
      if (downloadButton) {
        downloadButton.style.display = originalDisplay;
      }
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p className="loading-text">Loading ticket details...</p>
      </div>
    );
  }

  if (error) {
    return <div className="error-message">Error: {error}</div>;
  }

  if (!ticketData) {
    return <div className="no-data-message">No ticket details found for PNR: {pnr_number}.</div>;
  }

  // Destructure and parse all combined strings from ticketData
  const {
    pnr_number: pnr, // Rename to avoid conflict with `pnr_number` from searchParams
    issue_date_time,
    journey_date_time,
    departure_time,
    train_name_number,
    from_station,
    to_station,
    class_name,
    no_of_seats,
    fare,
    vat,
    service_charge,
    total_fare,
    passenger_name,
    identification_type,
    identification_number,
    mobile_number,
    coach_seat_names, // Assuming this is English only based on your example
  } = ticketData;

  const journeyDateTimeParsed = parseCombinedString(journey_date_time);

  const issueDateTimeParsed = parseCombinedString(issue_date_time);
  const trainNameNumberParsed = parseCombinedString(train_name_number);
  const fromStationParsed = parseCombinedString(from_station);
  const toStationParsed = parseCombinedString(to_station);
  const classNameParsed = parseCombinedString(class_name);
  const noOfSeatsParsed = parseCombinedString(no_of_seats);
  const fareParsed = parseCombinedString(fare);
  const vatParsed = parseCombinedString(vat);
  const serviceChargeParsed = parseCombinedString(service_charge);
  const totalFareParsed = parseCombinedString(total_fare);
  const passengerNameParsed = parseCombinedString(passenger_name);
  const identificationTypeParsed = parseCombinedString(identification_type);
  const identificationNumberParsed = parseCombinedString(identification_number);
  const mobileNumberParsed = parseCombinedString(mobile_number);


  return (
    <div className="ticket-page-container">
      <div className="ticket-wrapper">
        {/* Download Button */}
        <button
          id="download-ticket-btn" // Add ID for easy access during PDF generation
          onClick={generatePdf}
          className="download-button"
        >
          <Download size={20} />
          Download Ticket
        </button>

        {/* Ticket Container */}
        {/* Attach the ref here */}
        <div id="ticket-content" className="ticket-container" ref={ticketContentRef}>
          {/* Header */}
          <div className="header">
            <div className="logo-section">
              <div className="logo">
                🚂
              </div>
              <div className="title-section">
                <h1 className="main-title">
                  BANGLADESH RAILWAY
                </h1>
                <p className="sub-title">
                  বাংলাদেশ রেলওয়ে
                </p>
              </div>
            </div>
            <div className="powered-by">
              <p>Powered by</p>
              <p>Shohoz</p>
              <p>Synesis</p>
              <p className="powered-by-brand">Synesis JV</p>
            </div>
          </div>

          <div className="greeting-row">
            <div className="greeting-box">
              <strong>Dear MR {passengerNameParsed.en},</strong><br />
              Your request to book e-ticket for your journey in Bangladesh Railway was successful. You can travel on the train mentioned in
              the ticket subject to showing your NID or Photo ID card. The details of your e-ticket are as below:
            </div>
            <div className="qr-section">
              <div className="qr-code">
                {/* Dynamic QR Code from a service like api.qrserver.com */}
                {pnr && <img src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${pnr}`} alt="QR Code" />}
                {!pnr && <span className="qr-placeholder-text">No PNR</span>}
              </div>
            </div>
          </div>

          {/* Journey Information */}
          <div className="section-block">
            <h3 className="section-header">
              Journey Information (যাত্রার তথ্য)
            </h3>
            <table className="table">
              <tbody>
                <tr className="table-row">
                  <td className="table-cell-label">Issue Date & Time (ইস্যুর তারিখ ও সময়)</td>
                  <td className="table-cell-value">{issueDateTimeParsed.en} {issueDateTimeParsed.bn && `(${issueDateTimeParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Journey Date & Time (যাত্রার তারিখ ও সময়)</td>
                  <td className="table-cell-value">{journeyDateTimeParsed.en} {journeyDateTimeParsed.bn && `(${journeyDateTimeParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Train Name & Number (ট্রেন নাম ও নম্বর)</td>
                  <td className="table-cell-value">{trainNameNumberParsed.en} {trainNameNumberParsed.bn && `(${trainNameNumberParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">From Station (প্রস্থান স্টেশন)</td>
                  <td className="table-cell-value">{fromStationParsed.en} {fromStationParsed.bn && `(${fromStationParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">To Station (গন্তব্য স্টেশন)</td>
                  <td className="table-cell-value">{toStationParsed.en} {toStationParsed.bn && `(${toStationParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Class Name (শ্রেণীর নাম)</td>
                  <td className="table-cell-value">{classNameParsed.en} {classNameParsed.bn && `(${classNameParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Coach Name / Seat(s) (কোচের নাম / আসন)</td>
                  <td className="table-cell-value">{coach_seat_names}</td> {/* Assuming this is English only based on your data */}
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">No. of Seats (আসন সংখ্যা)</td>
                  <td className="table-cell-value">{noOfSeatsParsed.en} {noOfSeatsParsed.bn && `(${noOfSeatsParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">No. of Adult Passenger(s) (প্রাপ্তবয়স্ক যাত্রী সংখ্যা)</td>
                  <td className="table-cell-value">{noOfSeatsParsed.en} {noOfSeatsParsed.bn && `(${noOfSeatsParsed.bn})`}</td> {/* Assuming 1 adult per seat for simplicity */}
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">No. of Child Passenger(s) (শিশু যাত্রী সংখ্যা)</td>
                  <td className="table-cell-value">0 (০)</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Fare (ভাড়া)</td>
                  <td className="table-cell-value">BDT {fareParsed.en} {fareParsed.bn && `(${fareParsed.bn} টাকা)`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">VAT (ভ্যাট)</td>
                  <td className="table-cell-value">BDT {vatParsed.en} {vatParsed.bn && `(${vatParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Service Charge (সার্ভিস চার্জ)</td>
                  <td className="table-cell-value">BDT {serviceChargeParsed.en} {serviceChargeParsed.bn && `(${serviceChargeParsed.bn} টাকা)`}</td>
                </tr>
                <tr className="table-row total-row">
                  <td className="table-cell-label">Total Fare (মোট ভাড়া)**</td>
                  <td className="table-cell-value">BDT {totalFareParsed.en} {totalFareParsed.bn && `(${totalFareParsed.bn})`}</td>
                </tr>
              </tbody>
            </table>
            <p className="disclaimer">
              **Total Fare includes BDT 05 Booking Charge per seat for AC-B and E-BERTH seat classes. উল্লেখিত মোট ভাড়ার মধ্যে এসি-চেয়ার ও ই-বার্থ আসন টি মদিতে প্রতি আসনের জন্য ০৫ টাকা বুকিং চার্জ অন্তর্ভুক্ত।
            </p>
          </div>

          {/* Passenger Information */}
          <div className="section-block">
            <h3 className="section-header">
              Passenger Information (যাত্রীর তথ্য)
            </h3>
            <table className="table">
              <tbody>
                <tr className="table-row">
                  <td className="table-cell-label">Passenger Name (যাত্রীর নাম)</td>
                  <td className="table-cell-value">{passengerNameParsed.en} {passengerNameParsed.bn && `(${passengerNameParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Identification Type (পরিচয়পত্র ধরন)</td>
                  <td className="table-cell-value">{identificationTypeParsed.en} {identificationTypeParsed.bn && `(${identificationTypeParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">Identification Number (পরিচয়পত্র নম্বর)</td>
                  <td className="table-cell-value">{identificationNumberParsed.en} {identificationNumberParsed.bn && `(${identificationNumberParsed.bn})`}</td>
                </tr> 
                <tr className="table-row">
                  <td className="table-cell-label">Mobile Number (মোবাইল নম্বর)</td>
                  <td className="table-cell-value">{mobileNumberParsed.en} {mobileNumberParsed.bn && `(${mobileNumberParsed.bn})`}</td>
                </tr>
                <tr className="table-row">
                  <td className="table-cell-label">PNR Number (পিএনআর নম্বর)</td>
                  <td className="table-cell-value">{pnr}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Important Notes */}
          <div className="note-box">
            <h4 className="note-title">Please Note:</h4>
            <ul className="note-list">
              <li className="note-item">• Carrying NID or Photo ID while travelling is mandatory for each passenger.</li>
              <li className="note-item">• You can carry either soft copy or printed copy of your e-ticket while travelling.</li>
              <li className="note-item">• No need to print e-ticket from the counter.</li>
            </ul>
          </div>

          {/* Bengali Notes */}
          <div className="bengali-note-box">
            <h4 className="note-title">বিশেষ দ্রষ্টব্য:</h4>
            <ul className="note-list">
              <li className="note-item">• যাত্রার সময় প্রতিটি যাত্রীর জন্য জাতীয় পরিচয়পত্র বা ফটো পরিচয়পত্র বহন করা বাধ্যতামূলক।</li>
              <li className="note-item">• আপনি আপনার ই-টিকেট প্রিন্ট করে অথবা মোবাইলে সংরক্ষণ করে নিয়ে যেতে পারেন।</li>
              <li className="note-item">• কাউন্টার থেকে আলাদা করে টিকেট প্রিন্ট করানোর প্রয়োজন নেই।</li>
            </ul>
          </div>

          {/* Footer */}
          <div className="footer">
            <p>
              Wishing you a pleasant and safe journey<br />
              <span className="footer-brand">Bangladesh Railway</span>
            </p>
            <p>
              আপনার সুখকর এবং নিরাপদ যাত্রার জন্য শুভ কামনা।<br />
              <span className="footer-brand">বাংলাদেশ রেলওয়ে</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DownloadTicket;