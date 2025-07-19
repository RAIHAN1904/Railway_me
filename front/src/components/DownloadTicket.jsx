// DownloadTicket.jsx
import { Download } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import railwayLogo from '../icons/railwayLogo.png';


import './DownloadTicket.css';

const DownloadTicket = () => {
  const [searchParams] = useSearchParams();
  const pnr_number = searchParams.get('pnr_number');
  const arrival_date_time_param = searchParams.get('arrival_date_time');

  const [ticketData, setTicketData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const ticketContentRef = useRef(null);

  useEffect(() => {
    const fetchTicketDetails = async () => {
      if (!pnr_number) {
        setError('PNR Number is missing from the URL.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/service/ticket-details/${pnr_number}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setTicketData({
          ...response.data,
          arrival_date_time: arrival_date_time_param || response.data.arrival_date_time,
        });
      } catch (err) {
        setError('Failed to load ticket details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchTicketDetails();
  }, [pnr_number, arrival_date_time_param]);

  const parseCombinedString = (str) => {
    if (typeof str !== 'string' || !str.includes(',')) {
      return { en: str || '', bn: '' };
    }
    const parts = str.split(',');
    return { en: parts[0].trim(), bn: parts.slice(1).join(',').trim() };
  };

  const generatePdf = async () => {
    if (!ticketContentRef.current) return;

    const downloadButton = document.getElementById('download-ticket-btn');
    const originalDisplay = downloadButton ? downloadButton.style.display : '';
    if (downloadButton) downloadButton.style.display = 'none';

    try {
      const canvas = await html2canvas(ticketContentRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      const pdf = new jsPDF('p', 'mm', 'a4');

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgAspectRatio = canvas.width / canvas.height;
      const pdfAspectRatio = pdfWidth / pdfHeight;

      let finalWidth, finalHeight;
      if (imgAspectRatio > pdfAspectRatio) {
        finalWidth = pdfWidth;
        finalHeight = pdfWidth / imgAspectRatio;
      } else {
        finalHeight = pdfHeight;
        finalWidth = pdfHeight * imgAspectRatio;
      }

      const xOffset = (pdfWidth - finalWidth) / 2;
      const yOffset = (pdfHeight - finalHeight) / 2;

      pdf.addImage(imgData, 'JPEG', xOffset, yOffset, finalWidth, finalHeight);
      pdf.save(`ticket-${pnr_number || 'download'}.pdf`);
    } catch (err) {
      alert('Failed to generate PDF.');
    } finally {
      if (downloadButton) downloadButton.style.display = originalDisplay;
    }
  };

  if (loading) return <p>Loading ticket...</p>;
  if (error) return <p>{error}</p>;
  if (!ticketData) return <p>No data found.</p>;

  const { pnr_number: pnr, issue_date_time, journey_date_time, arrival_date_time, train_name_number,
    from_station, to_station, class_name, no_of_seats, fare, vat, service_charge, total_fare,
    passenger_name, identification_type, identification_number, mobile_number, coach_seat_names } = ticketData;

  const journeyParsed = parseCombinedString(journey_date_time);
  const arrivalParsed = parseCombinedString(arrival_date_time);
  const issueParsed = parseCombinedString(issue_date_time);
  const trainParsed = parseCombinedString(train_name_number);
  const fromParsed = parseCombinedString(from_station);
  const toParsed = parseCombinedString(to_station);
  const classParsed = parseCombinedString(class_name);
  const seatsParsed = parseCombinedString(no_of_seats);
  const fareParsed = parseCombinedString(fare);
  const vatParsed = parseCombinedString(vat);
  const serviceParsed = parseCombinedString(service_charge);
  const totalParsed = parseCombinedString(total_fare);
  const nameParsed = parseCombinedString(passenger_name);
  const idTypeParsed = parseCombinedString(identification_type);
  const idNumberParsed = parseCombinedString(identification_number);
  const mobileParsed = parseCombinedString(mobile_number);


  return (
    <div className="ticket-page-container">
      <div className="ticket-wrapper">
        <button id="download-ticket-btn" onClick={generatePdf} className="download-button">
          <Download size={20} /> Download Ticket
        </button>

        <div id="ticket-content" className="ticket-container" ref={ticketContentRef}>
          <img src={railwayLogo} alt="Bangladesh Railway Logo" className="railway-logo" />
          <h1 className="section-header">BANGLADESH RAILWAY / বাংলাদেশ রেলওয়ে</h1>

          <div className="greeting-row">
            <div className="greeting-box">
              <p>Dear {nameParsed.en},<br />
              Your request to book e-ticket for your journey in Bangladesh Railway was successful.
              / বাংলাদেশ রেলওয়েতে ভ্রমণের জন্য আপনার চাহিত ই-টিকিট সফলভাবে প্রদান করা হয়েছে।</p>
            </div>
            <div className="qr-code">
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${pnr}`} alt="QR Code" />
            </div>
          </div>

          <div className="section-block">
            <h3 className="section-header">Journey Information (যাত্রার তথ্য)</h3>
            <table className="table">
              <tbody>
                <tr><td className="table-cell-label">Issue Date & Time</td><td className="table-cell-value">{issueParsed.en} ({issueParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Journey Date & Time</td><td className="table-cell-value">{journeyParsed.en} ({journeyParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Arrival Date & Time</td><td className="table-cell-value">{arrivalParsed.en} ({arrivalParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Train Name & Number</td><td className="table-cell-value">{trainParsed.en} ({trainParsed.bn})</td></tr>
                <tr><td className="table-cell-label">From Station</td><td className="table-cell-value">{fromParsed.en} ({fromParsed.bn})</td></tr>
                <tr><td className="table-cell-label">To Station</td><td className="table-cell-value">{toParsed.en} ({toParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Class Name</td><td className="table-cell-value">{classParsed.en} ({classParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Coach Name / Seat(s)</td><td className="table-cell-value">{coach_seat_names}</td></tr>
                <tr><td className="table-cell-label">No. of Seats</td><td className="table-cell-value">{seatsParsed.en} ({seatsParsed.bn})</td></tr>
                <tr><td className="table-cell-label">No. of Adult Passenger(s)</td><td className="table-cell-value">{seatsParsed.en} ({seatsParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Fare</td><td className="table-cell-value">BDT {fareParsed.en} ({fareParsed.bn} টাকা)</td></tr>
                <tr><td className="table-cell-label">VAT</td><td className="table-cell-value">BDT {vatParsed.en} ({vatParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Service Charge</td><td className="table-cell-value">BDT {serviceParsed.en} ({serviceParsed.bn} টাকা)</td></tr>
                <tr className="total-row"><td className="table-cell-label">Total Fare**</td><td className="table-cell-value">BDT {totalParsed.en} ({totalParsed.bn})</td></tr>
              </tbody>
            </table>
            <p className="disclaimer">** Total Fare includes BDT 50 Bedding Charges per seat for AC_B and F_BERTH seat classes.</p>
          </div>

          <div className="section-block">
            <h3 className="section-header">Passenger Information (যাত্রীর তথ্য)</h3>
            <table className="table">
              <tbody>
                <tr><td className="table-cell-label">Passenger Name</td><td className="table-cell-value">{nameParsed.en} ({nameParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Identification Type</td><td className="table-cell-value">{idTypeParsed.en} ({idTypeParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Identification Number</td><td className="table-cell-value">{idNumberParsed.en} ({idNumberParsed.bn})</td></tr>
                <tr><td className="table-cell-label">Mobile Number</td><td className="table-cell-value">{mobileParsed.en} ({mobileParsed.bn})</td></tr>
                <tr><td className="table-cell-label">PNR Number</td><td className="table-cell-value">{pnr}</td></tr>
              </tbody>
            </table>
          </div>

          <div className="note-box">
            <h4 className="note-title">Please Note / খেয়াল করুন:</h4>
            <ul className="note-list">
              <li className="note-item">• Carrying NID or Photo ID while travelling is mandatory. / ফটো আইডি বা এনআইডি রাখা বাধ্যতামূলক।</li>
              <li className="note-item">• You can carry a soft or printed copy of your ticket. / ই-টিকিটের কপি সাথে রাখুন।</li>
              <li className="note-item">• No need to print from counter. / কাউন্টার থেকে প্রিন্ট করার প্রয়োজন নেই।</li>
            </ul>
          </div>
          <div className="footer">
            <p>Wishing you a pleasant and safe journey / আপনার ভ্রমণ সুখকর ও নিরাপদ হোক</p>
            <p> Powered by Sanjoy and Raihan </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DownloadTicket;