import { Ban, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';

const RailwayTicketConfirmation = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [val_id, setVal_id] = useState('');
  const [passenger_name, setPassenger_name] = useState('');
  const [journeyDate, setJourney_date] = useState('');
  const [fromStation, setFromStation] = useState('');
  const [toStation, setToStation] = useState('');
  const [train_name, setTrain_name] = useState('');
  const [train_id, setTrain_id] = useState('');
  const [journey_duration, setJourney_duration] = useState('');
  const [seat_class, setSeat_class] = useState('');
  const [departure_time, setDeparture_time] = useState('');
  const [realTime, setRealTime] = useState('');
  const [price, setTicket_price] = useState('');
  const [identity, setIdentity] = useState('');
  const [phone, setPhone] = useState('');
  const [tran_id,setTransection_id]=useState('');




    // Move the date formatting logic into useEffect
  useEffect(() => {
    const now = new Date();

    const formatDateTime = (date) => {
      const pad = (n) => n.toString().padStart(2, '0');

      const day = pad(date.getDate());
      const month = pad(date.getMonth() + 1);
      const year = date.getFullYear();

      const hours = pad(date.getHours());
      const minutes = pad(date.getMinutes());

      return `${day}-${month}-${year} ${hours}:${minutes}`;
    };

    const currentDateTime = formatDateTime(now);
    setRealTime(currentDateTime);
  }, []);

  console.log(val_id);

  // Cache for translated texts to avoid repeated API calls

  useEffect(() => {
    // Extract and set all the parameters
    setVal_id(searchParams.get('val_id') || '');
    setTicket_price(searchParams.get('ticket_price') || '');
    setPassenger_name(searchParams.get('passenger_name') || '');
    setIdentity(searchParams.get('identificationNumber') || '');
    setJourney_date(searchParams.get('journey_date') || '');
    setFromStation(searchParams.get('fromStation') || '');
    setToStation(searchParams.get('toStation') || '');
    setTrain_name(searchParams.get('train_name') || '');
    setTrain_id(searchParams.get('train_id') || '');
    setJourney_duration(searchParams.get('journey_duration') || '');
    setSeat_class(searchParams.get('seat_class') || '');
    setDeparture_time(searchParams.get('departure_time') || '');
    setPhone(searchParams.get('phone') || '');
    setTransection_id(searchParams.get('tran_id') || '');
  }, [searchParams]);


 const [translatedData, setTranslatedData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [translationCalled, setTranslationCalled] = useState(false);

   const [Bangla, setBangla] = useState({
    BanglaName: '',
    BanglaTrain: '',
    BanglaTrain_id: '',
    BanglaPhone: '',
    BanglaToStation:'',
    BanglaFromStation:'',
    BanglaSeatClass:'',
    BanglaJourneyDate:'',
    BanglaDeparture:'',
  });

  // console.log("dksfffffffffffffffffff")
  // console.log(translatedData)
  // ✅ Translation API call - only runs once when required data is available
  useEffect(() => {
    const fetchTranslation = async () => {
      // Only proceed if we have the required data and haven't called translation yet
      if (!passenger_name || !train_name || !train_id || !phone || translationCalled) {
        if (passenger_name && train_name && train_id && phone && !translationCalled) {
          // If all data is available but translation hasn't been called yet
          return;
        }
        // If some data is missing, don't show loading
        if (!passenger_name || !train_name || !train_id || !phone) {
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setTranslationCalled(true); // Mark that translation has been called
        
        const res = await axios.post(`http://localhost:8080/service/ask-gemini`, {
          words: [passenger_name, train_name, train_id, phone,toStation,fromStation,seat_class,journeyDate,departure_time]
        });
        
       console.log('Raw API response:', res.data);
        
        // ✅ Parse the response properly
        let parsedData;
        if (typeof res.data === 'string') {
          // If it's a string, split by comma
          parsedData = res.data.split(',').map(item => item.trim());
        } else if (Array.isArray(res.data)) {
          // If it's already an array
          parsedData = res.data;
        } else {
          // Fallback to original data
          parsedData = [passenger_name, train_name, train_id, phone,toStation,fromStation,seat_class,journeyDate,departure_time];
        }
        
        setTranslatedData(parsedData);
        
        // ✅ Set the Bangla object with parsed data
        setBangla({
          BanglaName: parsedData[0] || passenger_name,
          BanglaTrain: parsedData[1] || train_name,
          BanglaTrain_id: parsedData[2] || train_id,
          BanglaPhone: parsedData[3] || phone,
          BanglaToStation:parsedData[4] || toStation,
          BanglaFromStation:parsedData[5] || fromStation,
          BanglaSeatClass:parsedData[6] || seat_class,
          BanglaJourneyDate:parsedData[7] || journeyDate,
          BanglaDeparture:parsedData[8] || departure_time,

        });
        
        console.log('Parsed translation data:', parsedData);
        // console.log('Bangla object:', {
        //   BanglaName: parsedData[0],
        //   BanglaTrain: parsedData[1],
        //   BanglaTrain_id: parsedData[2],
        //   BanglaPhone: parsedData[3]

        // });
      } catch (error) {
        console.error("Translation error:", error);
        // On error, use original data instead of error message
        const fallbackData = [passenger_name, train_name, train_id, phone];
        setTranslatedData(fallbackData);
        
        // ✅ Set fallback Bangla object
        setBangla({
          BanglaName: passenger_name,
          BanglaTrain: train_name,
          BanglaTrain_id: train_id,
          BanglaPhone: phone,
          BanglaFromStation:fromStation,
          BanglaToStation:toStation,
          BanglaSeatClass:seat_class,
          BanglaJourneyDate:journeyDate,
          BanglaDeparture:departure_time,
        });
      } finally {
        setLoading(false);
      }
    };

    // Add a small delay to ensure all URL parameters are loaded
    const timeoutId = setTimeout(() => {
      fetchTranslation();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [passenger_name, train_name, train_id, phone, translationCalled]);

  // ✅ Show loading state while translation is in progress
  if (loading && (passenger_name && train_name && train_id && phone)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Translating content... Please wait.</p>
        </div>
      </div>
    );
  }

  console.log(val_id);


  const handleDownload = () => {
    // Hide the download button temporarily
    const downloadBtn = document.querySelector('button');
    const originalDisplay = downloadBtn.style.display;
    downloadBtn.style.display = 'none';

    // Add print styles to the page
    const printStyles = `
      <style id="print-styles">
        @media print {
          @page {
            margin: 0.3in !important;
            size: A4 !important;
          }
          
          html, body {
            height: auto !important;
            overflow: visible !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            font-size: 10px !important;
          }
          
          * {
            visibility: hidden;
            -webkit-print-color-adjust: exact !important;
            color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          #ticket-content, #ticket-content * {
            visibility: visible !important;
            -webkit-print-color-adjust: exact !important;
            color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          #ticket-content {
            position: static !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 8px !important;
            border: 3px solid #059669 !important;
            border-radius: 6px !important;
            box-shadow: none !important;
            background: white !important;
            max-width: none !important;
            font-size: 10px !important;
            page-break-inside: avoid !important;
          }
          
          button {
            display: none !important;
          }
          
          .header {
            display: grid !important;
            grid-template-columns: auto 1fr auto !important;
            gap: 8px !important;
            margin-bottom: 8px !important;
            align-items: center !important;
          }
          
          .logo {
            width: 35px !important;
            height: 35px !important;
            font-size: 18px !important;
            background-color: #fbbf24 !important;
            color: #059669 !important;
            border-radius: 50% !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
          }
          
          .main-title {
            font-size: 16px !important;
            color: #2563eb !important;
            font-weight: bold !important;
            margin: 0 !important;
          }
          
          .sub-title {
            font-size: 13px !important;
            color: #6b7280 !important;
            margin: 0 !important;
          }
          
          .powered-by {
            text-align: right !important;
            font-size: 9px !important;
            color: #4b5563 !important;
          }
          
          .greeting-row {
            display: flex !important;
            justify-content: space-between !important;
            align-items: flex-start !important;
            gap: 8px !important;
            margin-bottom: 8px !important;
          }
          
          .greeting-box {
            background-color: #eff6ff !important;
            padding: 6px !important;
            border-radius: 4px !important;
            font-size: 9px !important;
            line-height: 1.3 !important;
            flex: 1 !important;
          }
          
          .qr-section {
            flex-shrink: 0 !important;
          }
          
          .qr-code {
            width: 50px !important;
            height: 50px !important;
            background-color: #e5e7eb !important;
            border: 1px solid #d1d5db !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
          }
          
          .section-header {
            background-color: #059669 !important;
            color: white !important;
            padding: 6px 8px !important;
            font-size: 11px !important;
            font-weight: bold !important;
            margin: 0 !important;
            border-radius: 4px 4px 0 0 !important;
          }
          
          .table {
            width: 100% !important;
            border-collapse: collapse !important;
            border: 1px solid #d1d5db !important;
            border-top: none !important;
            margin-bottom: 8px !important;
          }
          
          .table td {
            padding: 3px 6px !important;
            font-size: 9px !important;
            line-height: 1.2 !important;
            border-bottom: 1px solid #d1d5db !important;
            vertical-align: middle !important;
          }
          
          .table td:first-child {
            background-color: #f3f4f6 !important;
            font-weight: 500 !important;
            border-right: 1px solid #d1d5db !important;
            width: 40% !important;
          }
          
          .note-box {
            background-color: #fefce8 !important;
            border: 1px solid #fde047 !important;
            padding: 6px !important;
            border-radius: 4px !important;
            margin-bottom: 6px !important;
            font-size: 8px !important;
          }
          
          .bengali-note-box {
            background-color: #eff6ff !important;
            border: 1px solid #93c5fd !important;
            padding: 6px !important;
            border-radius: 4px !important;
            margin-bottom: 6px !important;
            font-size: 8px !important;
          }
          
          .note-title {
            font-size: 9px !important;
            font-weight: bold !important;
            margin: 0 0 3px 0 !important;
          }
          
          .note-list {
            font-size: 8px !important;
            line-height: 1.3 !important;
            margin: 0 !important;
            padding: 0 !important;
            list-style: none !important;
          }
          
          .note-item {
            margin-bottom: 2px !important;
          }
          
          .footer {
            text-align: center !important;
            border-top: 1px solid #d1d5db !important;
            padding-top: 6px !important;
            font-size: 9px !important;
            color: #6b7280 !important;
            margin-top: 6px !important;
          }
          
          .footer-brand {
            font-weight: bold !important;
            color: #059669 !important;
          }
          
          .disclaimer {
            font-size: 8px !important;
            color: #6b7280 !important;
            margin-top: 3px !important;
            line-height: 1.2 !important;
          }
          
          .total-row {
            font-weight: bold !important;
          }
        }
      </style>
    `;
    
    // Add print styles to head
    document.head.insertAdjacentHTML('beforeend', printStyles);
    
    // Print the page
    window.print();

    setTimeout(() => {
      const printStyleEl = document.getElementById('print-styles');
      if (printStyleEl) printStyleEl.remove();
      downloadBtn.style.display = originalDisplay;
    }, 100);
  };

  const styles = {
    container: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: '#f5f5f5',
      padding: '10px',
      fontSize: '14px',
      fontFamily: 'Arial, sans-serif',
      boxSizing: 'border-box',
      overflowY: 'auto',
      overflowX: 'hidden',
      zIndex: 1000
    },
    wrapper: {
      maxWidth: '800px',
      margin: '0 auto',
      width: '100%',
      position: 'relative',
      minHeight: 'fit-content'
    },
    downloadButton: {
      backgroundColor: '#059669',
      color: 'white',
      border: 'none',
      padding: '12px 24px',
      borderRadius: '8px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      marginLeft: 'auto',
      marginBottom: '10px',
      fontSize: '16px',
      fontWeight: '500',
      position: 'sticky',
      top: '10px',
      zIndex: 10
    },
    downloadButtonHover: {
      backgroundColor: '#047857'
    },
    ticketContainer: {
      backgroundColor: 'white',
      border: '6px solid #059669',
      borderRadius: '8px',
      padding: '12px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      width: '100%',
      boxSizing: 'border-box'
    },
    header: {
      display: 'grid',
      gridTemplateColumns: 'auto 1fr auto',
      alignItems: 'center',
      gap: '12px',
      marginBottom: '16px'
    },
    logoSection: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    },
    logo: {
      width: '50px',
      height: '50px',
      backgroundColor: '#fbbf24',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '26px',
      fontWeight: 'bold',
      color: '#059669'
    },
    titleSection: {
      display: 'flex',
      flexDirection: 'column'
    },
    mainTitle: {
      fontSize: '20px',
      fontWeight: 'bold',
      color: '#2563eb',
      margin: '0'
    },
    subTitle: {
      fontSize: '16px',
      color: '#6b7280',
      margin: '0'
    },
    poweredBy: {
      textAlign: 'right',
      fontSize: '11px',
      color: '#4b5563',
      lineHeight: '1.3'
    },
    greetingRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: '12px',
      marginBottom: '16px'
    },
    greetingBox: {
      backgroundColor: '#eff6ff',
      padding: '12px',
      borderRadius: '8px',
      fontSize: '12px',
      lineHeight: '1.4',
      flex: '1'
    },
    qrSection: {
      flexShrink: 0
    },
    qrCode: {
      width: '80px',
      height: '80px',
      backgroundColor: '#e5e7eb',
      border: '2px solid #d1d5db',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '4px'
    },
    sectionHeader: {
      backgroundColor: '#059669',
      color: 'white',
      padding: '10px 14px',
      fontWeight: '700',
      borderRadius: '6px 6px 0 0',
      margin: '0',
      fontSize: '15px',
      textAlign: 'left'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      border: '1px solid #d1d5db',
      borderTop: 'none',
      borderRadius: '0 0 6px 6px',
      overflow: 'hidden'
    },
    tableRow: {
      borderBottom: '1px solid #d1d5db'
    },
    tableCellLabel: {
      backgroundColor: '#f3f4f6',
      padding: '6px 10px',
      fontWeight: '500',
      borderRight: '1px solid #d1d5db',
      fontSize: '12px',
      lineHeight: '1.3',
      verticalAlign: 'middle',
      width: '40%'
    },
    tableCellValue: {
      padding: '6px 10px',
      fontSize: '12px',
      lineHeight: '1.3',
      verticalAlign: 'middle'
    },
    totalRow: {
      fontWeight: 'bold'
    },
    noteBox: {
      backgroundColor: '#fefce8',
      border: '1px solid #fde047',
      padding: '12px',
      borderRadius: '8px',
      marginBottom: '12px'
    },
    bengaliNoteBox: {
      backgroundColor: '#eff6ff',
      border: '1px solid #93c5fd',
      padding: '12px',
      borderRadius: '8px',
      marginBottom: '12px'
    },
    noteTitle: {
      fontWeight: '600',
      marginBottom: '8px',
      fontSize: '13px'
    },
    noteList: {
      fontSize: '11px',
      lineHeight: '1.4',
      color: '#374151',
      margin: '0',
      paddingLeft: '0',
      listStyle: 'none'
    },
    noteItem: {
      marginBottom: '4px'
    },
    footer: {
      textAlign: 'center',
      borderTop: '1px solid #d1d5db',
      paddingTop: '12px',
      fontSize: '12px',
      color: '#6b7280',
      marginTop: '12px'
    },
    footerBrand: {
      fontWeight: '600',
      color: '#059669'
    },
    disclaimer: {
      fontSize: '10px',
      color: '#6b7280',
      marginTop: '6px',
      lineHeight: '1.3'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.wrapper}>
        {/* Download Button */}
        <button
          onClick={handleDownload}
          style={styles.downloadButton}
          onMouseOver={(e) => e.target.style.backgroundColor = styles.downloadButtonHover.backgroundColor}
          onMouseOut={(e) => e.target.style.backgroundColor = styles.downloadButton.backgroundColor}
        >
          <Download size={20} />
          Download Ticket
        </button>

        {/* Ticket Container */}
        <div id="ticket-content" className="ticket-container" style={styles.ticketContainer}>
          {/* Header */}
          <div className="header" style={styles.header}>
            <div className="logo-section" style={styles.logoSection}>
              <div className="logo" style={styles.logo}>
                🚂
              </div>
              <div className="title-section" style={styles.titleSection}>
                <h1 className="main-title" style={styles.mainTitle}>
                  BANGLADESH RAILWAY
                </h1>
                <p className="sub-title" style={styles.subTitle}>
                  বাংলাদেশ রেলওয়ে
                </p>
              </div>
            </div>
            <div className="powered-by" style={styles.poweredBy}>
              <p style={{ margin: '0', color: '#6b7280' }}>Powered by</p>
              <p style={{ margin: '0', fontWeight: '600' }}>Shohoz</p>
              <p style={{ margin: '0', fontWeight: '600' }}>Synesis</p>
              <p style={{ margin: '0', fontWeight: '600', color: '#059669' }}>Synesis JV</p>
            </div>
          </div>

          <div className="greeting-row" style={styles.greetingRow}>
            <div className="greeting-box" style={styles.greetingBox}>
              <strong>Dear MR {passenger_name},</strong><br />
              Your request to book e-ticket for your journey in Bangladesh Railway was successful. You can travel on the train mentioned in
              the ticket subject to showing your NID or Photo ID card. The details of your e-ticket are as below:
            </div>
            <div className="qr-section" style={styles.qrSection}>
              <div className="qr-code" style={styles.qrCode}>
                {/* QR Code placeholder */}
                <span style={{fontSize: '10px', color: '#666'}}>QR Code</span>
              </div>
            </div>
          </div>

          {/* Journey Information */}
          <div style={{ marginBottom: '16px' }}>
            <h3 className="section-header" style={styles.sectionHeader}>
              Journey Information (যাত্রার তথ্য)
            </h3>
            <table className="table" style={styles.table}>
              <tbody>
                {[
                  ['Issue Date & Time (ইস্যুর তারিখ ও সময়)', `${realTime} `],
                  ['Journey Date & Time (যাত্রার তারিখ ও সময়)', `${journeyDate} ${departure_time} (${Bangla.BanglaJourneyDate} ${Bangla.BanglaDeparture})`],
                  ['Train Name & Number (ট্রেন নাম ও নম্বর)', `${train_name}[ ${train_id} ] (${Bangla.BanglaTrain} [${Bangla.BanglaTrain_id}])`],
                  ['From Station (প্রস্থান স্টেশন)', `${fromStation} ( ${Bangla.BanglaFromStation}) `],
                  ['To Station (গন্তব্য স্টেশন)', `${toStation} (${Bangla.BanglaToStation})`],
                  ['Class Name (শ্রেণীর নাম)', `${seat_class} (${Bangla.BanglaSeatClass}) `],
                  ['Coach Name / Seat(s) (কোচের নাম / আসন)', 'GHA-70 (ঘ-৭০)'],
                  ['No. of Seats (আসন সংখ্যা)', '1 (১)'],
                  ['No. of Adult Passenger(s) (প্রাপ্তবয়স্ক যাত্রী সংখ্যা)', '1 (১)'],
                  ['No. of Child Passenger(s) (শিশু যাত্রী সংখ্যা)', '0 (০)'],
                  ['Fare (ভাড়া)', 'BDT 1,235.00 (১,২৩৫.০০ টাকা)'],
                  ['VAT (ভ্যাট)', 'BDT 185.00 (১৮৫.০০ টাকা)'],
                  ['Service Charge (সার্ভিস চার্জ)', 'BDT 20.00 (২০.০০ টাকা)'],
                  ['Total Fare (মোট ভাড়া)**', `${price} (${ price})`]
                ].map(([label, value], index) => (
                  <tr key={index} style={styles.tableRow}>
                    <td style={styles.tableCellLabel}>
                      {label}
                    </td>
                    <td style={{
                      ...styles.tableCellValue,
                      ...(index === 13 ? styles.totalRow : {})
                    }}>
                      {value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p style={styles.disclaimer}>
              **Total Fare includes BDT 05 Booking Charge per seat for AC-B and E-BERTH seat classes. উল্লেখিত মোট ভাড়ার মধ্যে এসি-চেয়ার ও ই-বার্থ আসন টি মদিতে প্রতি আসনের জন্য ০৫ টাকা বুকিং চার্জ অন্তর্ভুক্ত।
            </p>
          </div>

          {/* Passenger Information */}
          <div style={{ marginBottom: '16px' }}>
            <h3 className="section-header" style={styles.sectionHeader}>
              Passenger Information (যাত্রীর তথ্য)
            </h3>
            <table className="table" style={styles.table}>
              <tbody>
                {[
                  ['Passenger Name (যাত্রীর নাম)', `${passenger_name} (${Bangla.BanglaName})`],
                  ['Identification Type (পরিচয়পত্র ধরন)', 'NID (এন আই ডি)'],
                  ['Identification Number (পরিচয়পত্র নম্বর)', `${identity}`],
                  ['Mobile Number (মোবাইল নম্বর)', `${phone} (${Bangla.BanglaPhone})`],
                  ['PNR Number (পিএনআর নম্বর)', `${tran_id}`]
                ].map(([label, value], index) => (
                  <tr key={index} style={styles.tableRow}>
                    <td style={styles.tableCellLabel}>
                      {label}
                    </td>
                    <td style={styles.tableCellValue}>
                      {value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Important Notes */}
          <div className="note-box" style={styles.noteBox}>
            <h4 className="note-title" style={styles.noteTitle}>Please Note:</h4>
            <ul style={styles.noteList}>
              <li style={styles.noteItem}>• Carrying NID or Photo ID while travelling is mandatory for each passenger.</li>
              <li style={styles.noteItem}>• You can carry either soft copy or printed copy of your e-ticket while travelling.</li>
              <li style={styles.noteItem}>• No need to print e-ticket from the counter.</li>
            </ul>
          </div>

          {/* Bengali Notes */}
          <div className="bengali-note-box" style={styles.bengaliNoteBox}>
            <h4 className="note-title" style={styles.noteTitle}>বিশেষ দ্রষ্টব্য:</h4>
            <ul style={styles.noteList}>
              <li style={styles.noteItem}>• যাত্রার সময় প্রতিটি যাত্রীর জন্য জাতীয় পরিচয়পত্র বা ফটো পরিচয়পত্র বহন করা বাধ্যতামূলক।</li>
              <li style={styles.noteItem}>• আপনি আপনার ই-টিকেট প্রিন্ট করে অথবা মোবাইলে সংরক্ষণ করে নিয়ে যেতে পারেন।</li>
              <li style={styles.noteItem}>• কাউন্টার থেকে আলাদা করে টিকেট প্রিন্ট করানোর প্রয়োজন নেই।</li>
            </ul>
          </div>

          {/* Footer */}
          <div className="footer" style={styles.footer}>
            <p style={{ margin: '0 0 6px 0' }}>
              Wishing you a pleasant and safe journey<br />
              <span style={styles.footerBrand}>Bangladesh Railway</span>
            </p>
            <p style={{ margin: '0' }}>
              আপনার সুখকর এবং নিরাপদ যাত্রার জন্য শুভ কামনা।<br />
              <span style={styles.footerBrand}>বাংলাদেশ রেলওয়ে</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RailwayTicketConfirmation;