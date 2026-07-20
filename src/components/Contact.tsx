import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Phone, 
  Mail, 
  Clock, 
  MapPin, 
  Send, 
  CheckCircle, 
  AlertTriangle, 
  Compass, 
  Navigation, 
  Locate, 
  DollarSign, 
  Check, 
  HelpCircle, 
  ShieldCheck,
  MessageCircle,
  FileText
} from 'lucide-react';
import PageHero from './PageHero';
import { jsPDF } from 'jspdf';

// Climate Tech Headquarters Location coordinates (near Lumumba Drive/Thika Rd, Roysambu)
const BASE_LAT = -1.2198227;
const BASE_LNG = 36.8875903;

interface KenyaZone {
  name: string;
  lat: number;
  lng: number;
  distance: number; // fallback hardcoded distance in case GPS is not used
  estDurationMin: number; // estimated transit duration in minutes
}

const KENYA_ZONES: KenyaZone[] = [
  { name: 'Nairobi (County & Metro)', lat: -1.2921, lng: 36.8219, distance: 1.2, estDurationMin: 15 },
  { name: 'Kiambu (Ruiru, Thika, Town)', lat: -1.1500, lng: 36.9167, distance: 15.0, estDurationMin: 35 },
  { name: 'Mombasa (Coast Region)', lat: -4.0435, lng: 39.6682, distance: 2.5, estDurationMin: 20 },
  { name: 'Kisumu (Nyanza Region)', lat: -0.1022, lng: 34.7617, distance: 3.0, estDurationMin: 25 },
  { name: 'Nakuru (Rift Valley)', lat: -0.3031, lng: 36.0800, distance: 1.8, estDurationMin: 18 },
  { name: 'Eldoret (North Rift)', lat: 0.5143, lng: 35.2698, distance: 2.2, estDurationMin: 22 },
  { name: 'Machakos (Metro East)', lat: -1.5167, lng: 37.2667, distance: 12.0, estDurationMin: 40 },
  { name: 'Kajiado (Ngong, Kitengela)', lat: -1.5000, lng: 36.8000, distance: 8.5, estDurationMin: 35 },
  { name: 'Nyeri (Mt. Kenya)', lat: -0.4201, lng: 36.9476, distance: 4.5, estDurationMin: 30 },
  { name: 'Meru (Eastern Region)', lat: 0.0514, lng: 37.6456, distance: 5.0, estDurationMin: 30 },
  { name: 'Kakamega (Western Region)', lat: 0.2833, lng: 34.7500, distance: 3.5, estDurationMin: 25 },
  { name: 'Kisii (South Nyanza)', lat: -0.6817, lng: 34.7667, distance: 4.0, estDurationMin: 28 },
];

// Helper function to calculate Haversine distance in km
function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10; // 1 decimal place
}

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    serviceType: 'Emergency Plumbing',
    urgency: 'Immediate (Emergency)',
    details: '',
  });

  const [selectedZone, setSelectedZone] = useState<string>('Nairobi (County & Metro)');
  const [isCustomLocation, setIsCustomLocation] = useState(false);
  const [customLocationName, setCustomLocationName] = useState('');
  
  // GPS Geolocation state
  const [isLocating, setIsLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Computed Dispatch parameters
  const [distance, setDistance] = useState<number>(1.2);
  const [estimatedDuration, setEstimatedDuration] = useState<number>(15);
  const cancellationFee = 2000;
  const [withinRadius, setWithinRadius] = useState<boolean>(true);

  // Secure booking cancellation policy acceptance state
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [currentTicketId, setCurrentTicketId] = useState('');
  const [currentIssueDate, setCurrentIssueDate] = useState('');

  // Handle auto-calculation whenever location states change
  useEffect(() => {
    if (gpsCoords) {
      // Find the nearest regional hub and calculate distance relative to its center
      let nearestHub = KENYA_ZONES[0];
      let minDistance = calculateHaversineDistance(nearestHub.lat, nearestHub.lng, gpsCoords.lat, gpsCoords.lng);
      
      for (const zone of KENYA_ZONES) {
        const d = calculateHaversineDistance(zone.lat, zone.lng, gpsCoords.lat, gpsCoords.lng);
        if (d < minDistance) {
          minDistance = d;
          nearestHub = zone;
        }
      }
      
      setDistance(minDistance);
      // Rough estimation of driving duration (average 2.2 minutes per km + 8 mins base preparation)
      setEstimatedDuration(Math.max(10, Math.round(minDistance * 2.2 + 8)));
    } else if (isCustomLocation) {
      // For typed custom location without GPS, default to 8.5km to estimate within active zone
      setDistance(8.5);
      setEstimatedDuration(30);
    } else {
      // Predefined Zone lookup
      const zoneObj = KENYA_ZONES.find(z => z.name === selectedZone);
      if (zoneObj) {
        setDistance(zoneObj.distance);
        setEstimatedDuration(zoneObj.estDurationMin);
      }
    }
  }, [selectedZone, isCustomLocation, gpsCoords]);

  // Monitor if client is within 25km primary dispatch radius from any nearest regional hub
  useEffect(() => {
    setWithinRadius(distance <= 25.0);
  }, [distance]);

  // GPS Geolocation Handler
  const handleLocateMe = () => {
    setIsLocating(true);
    setGpsError(null);

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setGpsCoords(coords);
        setIsCustomLocation(false);
        setSelectedZone('GPS Detected Location');
        setIsLocating(false);
      },
      (error) => {
        console.error('GPS error:', error);
        setGpsError('Unable to retrieve location. Please select your neighborhood from the menu.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleZoneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setGpsCoords(null);
    if (val === 'custom') {
      setIsCustomLocation(true);
      setSelectedZone('custom');
    } else {
      setIsCustomLocation(false);
      setSelectedZone(val);
    }
  };

  const handleDownloadPDF = (passedTicketId?: string, passedIssueDate?: string) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const ticketId = passedTicketId || currentTicketId || `CT-${Math.floor(100000 + Math.random() * 900000)}`;
      const issueDate = passedIssueDate || currentIssueDate || new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' });
      const destination = gpsCoords 
        ? `GPS Coordinates (${gpsCoords.lat.toFixed(5)}, ${gpsCoords.lng.toFixed(5)})` 
        : isCustomLocation 
          ? customLocationName || 'Custom Unlisted Kenya Address'
          : selectedZone;

      // Draw background header block
      doc.setFillColor(18, 140, 126);
      doc.rect(0, 0, 210, 8, 'F');

      // Title & Header info
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text('CLIMATE TECH PLUMBING & RENOVATORS', 20, 25);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('Precision Sanitary, Water Infrastructure & Emergency Response — Nationwide, Kenya', 20, 31);
      doc.text('Phone: +254 720 219 802 | Email: clintonkiruki@gmail.com', 20, 36);

      // Divider line
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(20, 42, 190, 42);

      // Ticket Label
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(18, 140, 126);
      doc.text('DISPATCH TICKET & RECEIPT', 20, 50);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Ticket ID: ${ticketId}`, 20, 57);
      doc.text(`Issued: ${issueDate}`, 20, 63);
      doc.text('Status: APPROVED & DISPATCHED', 20, 69);

      // Section 1: Client Details
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(20, 77, 170, 34, 3, 3, 'F');
      doc.setDrawColor(241, 245, 249);
      doc.roundedRect(20, 77, 170, 34, 3, 3, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text('CLIENT DETAILS', 25, 83);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text('Name:', 25, 89);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(formData.name, 45, 89);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Phone:', 25, 94);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(formData.phone, 45, 94);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Email:', 25, 99);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(formData.email || 'N/A', 45, 99);

      // Section 2: Dispatch Metrics
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(20, 119, 170, 50, 3, 3, 'F');
      doc.setDrawColor(241, 245, 249);
      doc.roundedRect(20, 119, 170, 50, 3, 3, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(18, 140, 126);
      doc.text('DISPATCH & ROUTING METRICS', 25, 125);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text('Service Type:', 25, 131);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(formData.serviceType, 55, 131);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Urgency Level:', 25, 136);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(formData.urgency, 55, 136);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Target Destination:', 25, 141);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const finalDest = destination.length > 55 ? destination.substring(0, 52) + '...' : destination;
      doc.text(finalDest, 55, 141);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Calculated Distance:', 25, 146);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(`${distance} km`, 55, 146);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Est. Mobilization:', 25, 151);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(`~${estimatedDuration} minutes`, 55, 151);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Additional Details:', 25, 156);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 116, 139);
      const detailsText = formData.details || 'None provided';
      const truncatedDetails = detailsText.length > 55 ? detailsText.substring(0, 52) + '...' : detailsText;
      doc.text(truncatedDetails, 55, 156);

      // Section 3: Policy Agreement
      doc.setFillColor(254, 242, 242);
      doc.roundedRect(20, 177, 170, 32, 3, 3, 'F');
      doc.setDrawColor(254, 226, 226);
      doc.roundedRect(20, 177, 170, 32, 3, 3, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(185, 28, 28);
      doc.text('MOBILIZATION & LATE CANCELLATION POLICY', 25, 183);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(127, 29, 29);
      doc.text('1. Mobilization/Transit Fee is KES 0 if work/repair is completed successfully.', 25, 189);
      doc.text(`2. Late cancellation or sudden turn-away fee of KES ${cancellationFee} applies only if you cancel`, 25, 194);
      doc.text('   the dispatcher or turn them away after the plumber has arrived on-site.', 25, 199);
      doc.setFont('helvetica', 'bold');
      doc.text('✓ STATUS: AGREED & DIGITALLY CONFIRMED', 25, 204);

      // Footer divide
      doc.setDrawColor(226, 232, 240);
      doc.line(20, 222, 190, 222);

      // Signatures
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text('Head of Engineering & Dispatch:', 20, 232);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Clinton Kiruki', 20, 237);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('Climate Tech Operations Desk', 20, 241);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(18, 140, 126);
      doc.text('APPROVED', 140, 232);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('System Verified Dispatch', 140, 236);
      doc.text(`Verification: ${ticketId.replace('CT-', 'VER-')}`, 140, 240);

      // Small disclaimer text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Please present this receipt to the on-site technician. Climate Tech Renovators is committed to providing', 20, 260);
      doc.text('fair, high-precision sanitary, plumbing & remodeling services. Thank you for choosing Climate Tech.', 20, 264);

      doc.save(`ClimateTech_DispatchReceipt_${ticketId}.pdf`);
    } catch (err) {
      console.error('Error generating PDF:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) {
      alert('Please fill in your name and telephone number.');
      return;
    }

    if (!agreedToTerms) {
      setAttemptedSubmit(true);
      alert('Please read and agree to the Climate Tech Cancellation Policy & Mobilization Terms before submitting.');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const locationLabel = gpsCoords 
        ? `GPS Coordinates (${gpsCoords.lat.toFixed(5)}, ${gpsCoords.lng.toFixed(5)})` 
        : isCustomLocation 
          ? customLocationName || 'Custom Unlisted Kenya Address'
          : selectedZone;

      const ticketId = `CT-${Math.floor(100000 + Math.random() * 900000)}`;
      const issueDate = new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' });
      setCurrentTicketId(ticketId);
      setCurrentIssueDate(issueDate);

      // Construct a beautiful, complete, and self-contained WhatsApp text ticket
      const whatsappText = `*CLIMATE TECH DISPATCH TICKET*\n` +
        `--------------------------------------------------\n` +
        `*Ticket ID:* ${ticketId}\n` +
        `*Issued:* ${issueDate}\n` +
        `*Status:* APPROVED & DISPATCHED\n` +
        `--------------------------------------------------\n` +
        `*Client Name:* ${formData.name}\n` +
        `*Phone:* ${formData.phone}\n` +
        (formData.email ? `*Email:* ${formData.email}\n` : '') +
        `*Service:* ${formData.serviceType}\n` +
        `*Urgency:* ${formData.urgency}\n` +
        `*Location:* ${locationLabel}\n` +
        `*Distance:* ${distance} km\n` +
        `*Transit Time:* ~${estimatedDuration} mins\n` +
        `*Late Fee Policy:* Agreed to KES ${cancellationFee} Late Turn-Away Fee.\n` +
        `*Details:* ${formData.details || 'None provided'}\n` +
        `--------------------------------------------------\n` +
        `*Verification Code:* ${ticketId.replace('CT-', 'VER-')}\n` +
        `_Sent via Climate Tech Digital Dispatch Desk_`;

      const encodedText = encodeURIComponent(whatsappText);
      const waUrl = `https://wa.me/254720219802?text=${encodedText}`;
      setWhatsappUrl(waUrl);

      // Trigger automatic PDF generation and download instantly on submit
      try {
        handleDownloadPDF(ticketId, issueDate);
      } catch (pdfErr) {
        console.error('Error auto-generating/downloading PDF during submit:', pdfErr);
      }

      // Submit to Formspree in the background to log the data
      await fetch('https://formspree.io/f/mlgqrqgz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          Name: formData.name,
          Phone: formData.phone,
          Email: formData.email,
          Service: formData.serviceType,
          Urgency: formData.urgency,
          Details: formData.details,
          Location: locationLabel,
          DistanceKm: `${distance} km`,
          EstimatedTransitMin: `${estimatedDuration} mins`,
          Within10kmRadius: withinRadius ? 'YES (Within 10km Zone)' : 'NO (Extended Zone)',
          CancellationTurnAwayFee: `KES ${cancellationFee} (Applicable only on sudden refusal/cancellation after plumber arrival)`,
          CancellationAgreement: 'AGREED TO PAY KES 2000 IF WORK CANCELLED AFTER ON-SITE ARRIVAL',
          WhatsAppRedirectUrl: waUrl,
          TicketId: ticketId
        })
      }).catch(err => {
        console.error('Background Formspree logging error:', err);
      });

      // Attempt immediate redirection to WhatsApp
      try {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      } catch (err) {
        console.warn('Browser blocked auto-opening WhatsApp. Fallback to click button.', err);
      }

      setIsSubmitting(false);
      setSubmitSuccess(true);
    } catch (error) {
      console.error('Error submitting form:', error);
      setIsSubmitting(false);
      setSubmitSuccess(true);
    }
  };

  const servicesList = [
    'Emergency Plumbing',
    'Leak Detection & Repair',
    'Drain Cleaning',
    'Toilet Installation',
    'Water Heater Installation',
    'Pipe Repairs',
    'Bathroom Renovations',
    'Commercial Plumbing'
  ];

  return (
    <>
      <PageHero
        title="Secure Dispatch Desk"
        subtitle="Need immediate emergency assistance or planning a custom sanitary installation? Calculate your transit mobilization and lock in an on-site technician dispatch securely."
        bgImage="/images/contact/contact_hero.jpg"
        category="Rapid Response Booking"
      />
      <section id="contact" className="py-24 bg-gradient-to-b from-[#fef2f2]/60 via-[#f4f9ff]/70 to-white scroll-mt-10 relative overflow-hidden">
        {/* Decorative colored glow spheres */}
        <div className="absolute top-1/3 left-0 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/3 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          
          <div className="grid lg:grid-cols-12 gap-12 items-stretch" id="contact-panel-grid">
            
            {/* Left Column: Fast contact detail cards + map */}
            <motion.div 
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-5 flex flex-col gap-6"
            >
              
              {/* Quick Contact Info Box */}
              <div className="bg-brand-950 text-white rounded-3xl p-8 border border-brand-900 shadow-xl relative overflow-hidden">
                <div className="absolute bottom-0 right-0 w-40 h-40 bg-brand-600 rounded-full blur-3xl opacity-15"></div>
                
                <h3 className="font-display font-extrabold text-xl tracking-tight mb-6">
                  Climate Tech Dispatch Desk
                </h3>
   
                <div className="space-y-6">
                  {/* Phone */}
                  <a href="tel:+254720219802" className="flex items-start gap-4 group" id="contact-phone-link">
                    <div className="w-10 h-10 bg-brand-800 rounded-xl flex items-center justify-center shrink-0 text-brand-400 group-hover:bg-brand-600 group-hover:text-white transition-all">
                      <Phone className="w-5 h-5 fill-current" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-brand-400 uppercase">Emergency Hot-line (24/7)</p>
                      <p className="text-base sm:text-lg font-bold font-sans mt-0.5 group-hover:text-brand-300 transition-colors">
                        +254 720 219 802
                      </p>
                    </div>
                  </a>
   
                  {/* Email */}
                  <a href="mailto:clintonkiruki@gmail.com" className="flex items-start gap-4 group" id="contact-email-link">
                    <div className="w-10 h-10 bg-brand-800 rounded-xl flex items-center justify-center shrink-0 text-brand-400 group-hover:bg-brand-600 group-hover:text-white transition-all">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-brand-400 uppercase">General Inquiries</p>
                      <p className="text-base sm:text-lg font-bold font-sans mt-0.5 group-hover:text-brand-300 transition-colors">
                        clintonkiruki@gmail.com
                      </p>
                    </div>
                  </a>

                  {/* Office Location */}
                  <a 
                    href="https://www.google.com/maps/place/Climate+Tech+Plumbing+and+Renovators/@-1.2976188,31.8775412,6z/data=!4m6!3m5!1s0x182f3fc0a26c4fa3:0xf0b519d5f4f0ea7b!8m2!3d-1.2198227!4d36.8875903!16s%2Fg%2F11ptl7y97s"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-4 group"
                    id="contact-address-link"
                  >
                    <div className="w-10 h-10 bg-brand-800 rounded-xl flex items-center justify-center shrink-0 text-brand-400 group-hover:bg-brand-600 group-hover:text-white transition-all">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-brand-400 uppercase">Business Address</p>
                      <p className="text-sm font-semibold font-sans mt-0.5 leading-relaxed text-brand-100 group-hover:text-brand-300 transition-colors">
                        Headquarters: Nairobi County,<br />
                        Nationwide Operations, Kenya
                      </p>
                    </div>
                  </a>

                  {/* Business Hours */}
                  <div className="flex items-start gap-4 border-t border-brand-900 pt-6">
                    <div className="w-10 h-10 bg-brand-800 rounded-xl flex items-center justify-center shrink-0 text-brand-400">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-brand-400 uppercase">Operating Hours</p>
                      <p className="text-sm font-semibold font-sans mt-0.5 leading-relaxed text-brand-100">
                        Open Daily: 8:00 AM - 5:00 PM<br />
                        Emergency Support: <span className="text-emerald-400 font-bold">24 Hours / 7 Days</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Google Map Box */}
              <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-md h-72 relative group">
                <iframe
                  title="Climate Tech Kenya HQ Map"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3988.8573215286523!2d36.8854016!3d-1.2198227!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x182f3fc0a26c4fa3%3A0xf0b519d5f4f0ea7b!2sClimate%20Tech%20Plumbing%20and%20Renovators!5e0!3m2!1sen!2ske!4v1710000000000!5m2!1sen!2ske"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="grayscale-[20%] group-hover:grayscale-0 transition-all duration-500"
                ></iframe>
                <div className="absolute bottom-3 left-3 bg-brand-950/80 backdrop-blur-md text-white text-[10px] font-semibold font-mono px-2.5 py-1 rounded-md">
                  ✓ Coverage Active: 45m dispatch Zone
                </div>
                <a 
                  href="https://www.google.com/maps/place/Climate+Tech+Plumbing+and+Renovators/@-1.2976188,31.8775412,6z/data=!4m6!3m5!1s0x182f3fc0a26c4fa3:0xf0b519d5f4f0ea7b!8m2!3d-1.2198227!4d36.8875903!16s%2Fg%2F11ptl7y97s"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute top-3 right-3 bg-brand-600 hover:bg-brand-500 text-white text-[10px] font-semibold font-mono px-2.5 py-1.5 rounded-md shadow-md flex items-center gap-1 transition-all hover:scale-105 active:scale-95"
                >
                  Get Directions ↗
                </a>
              </div>

            </motion.div>

            {/* Right Column: Secure Reservation Form with interactive success overlays */}
            <motion.div 
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm relative flex flex-col justify-center" 
              id="contact-form-frame"
            >
              <AnimatePresence mode="wait">
                {!submitSuccess ? (
                  <motion.div
                    key="form-fields"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="flex items-center gap-2 px-3 py-1 bg-red-50 border border-red-100 text-red-700 text-xs font-semibold self-start rounded-full mb-6 uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5 fill-red-500 text-white" />
                      Anti-Resource Waste Dispatch Check
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid sm:grid-cols-2 gap-5">
                        {/* Name */}
                        <div>
                          <label className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider mb-2">
                            Your Full Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="Sarah Jenkins"
                            className="w-full bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-4 py-3 rounded-xl text-sm transition-all shadow-xs"
                          />
                        </div>

                        {/* Phone */}
                        <div>
                          <label className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider mb-2">
                            M-Pesa / Phone Number *
                          </label>
                          <input
                            type="tel"
                            required
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            placeholder="e.g. +254 720 219 802"
                            className="w-full bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-4 py-3 rounded-xl text-sm transition-all shadow-xs"
                          />
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-5">
                        {/* Email */}
                        <div>
                          <label className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider mb-2">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            placeholder="sarah@example.com"
                            className="w-full bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-4 py-3 rounded-xl text-sm transition-all shadow-xs"
                          />
                        </div>

                        {/* Service Choice */}
                        <div>
                          <label htmlFor="service-needed" className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider mb-2">
                            Service Needed
                          </label>
                          <select
                            id="service-needed"
                            value={formData.serviceType}
                            onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                            className="w-full bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-4 py-3 rounded-xl text-sm transition-all"
                          >
                            {servicesList.map((srv) => (
                              <option key={srv} value={srv}>{srv}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-5">
                        {/* Urgency */}
                        <div>
                          <label htmlFor="urgency-level" className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider mb-2">
                            Urgency Level
                          </label>
                          <select
                            id="urgency-level"
                            value={formData.urgency}
                            onChange={(e) => setFormData({ ...formData, urgency: e.target.value })}
                            className="w-full bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-4 py-3 rounded-xl text-sm transition-all"
                          >
                            <option value="Immediate (Emergency)">Immediate (Emergency Repair)</option>
                            <option value="Same-Day Service">Same-Day Service Preferred</option>
                            <option value="Within 48 hours">Within 48 hours</option>
                            <option value="Scheduled Remodel">Scheduled Renovation / Project</option>
                          </select>
                        </div>

                        {/* Location Selector */}
                        <div>
                          <label className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider mb-2">
                            Booking Location / Region *
                          </label>
                          <div className="flex gap-2">
                            <select
                              value={isCustomLocation ? 'custom' : selectedZone}
                              onChange={handleZoneChange}
                              className="grow bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-3 py-3 rounded-xl text-sm transition-all"
                            >
                              <optgroup label="Select Region / Hub">
                                {KENYA_ZONES.map((zone) => (
                                  <option key={zone.name} value={zone.name}>
                                    {zone.name}
                                  </option>
                                ))}
                                <option value="custom">Other / Custom Location</option>
                              </optgroup>
                            </select>

                            <button
                              type="button"
                              onClick={handleLocateMe}
                              disabled={isLocating}
                              className={`px-3.5 rounded-xl border flex items-center justify-center transition-all ${
                                gpsCoords 
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600' 
                                  : 'bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-500'
                              }`}
                              title="Detect exact location using GPS"
                            >
                              {isLocating ? (
                                <div className="w-4 h-4 border-2 border-gray-300 border-t-brand-600 rounded-full animate-spin"></div>
                              ) : (
                                <Locate className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Custom location text input */}
                      {isCustomLocation && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="space-y-1.5"
                        >
                          <label className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider">
                            Type Your Exact Address / Building Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={customLocationName}
                            onChange={(e) => setCustomLocationName(e.target.value)}
                            placeholder="e.g. Nyali Estate, Mombasa or Milimani, Nakuru or Roysambu, Nairobi"
                            className="w-full bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-4 py-3 rounded-xl text-sm transition-all shadow-xs"
                          />
                        </motion.div>
                      )}

                      {/* GPS coordinates & errors helper */}
                      {gpsError && (
                        <div className="text-xs text-rose-600 flex items-center gap-1.5 font-sans bg-rose-50/50 p-2.5 rounded-lg border border-rose-100">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{gpsError}</span>
                        </div>
                      )}
                      {gpsCoords && (
                        <div className="text-xs text-emerald-700 flex items-center gap-1.5 font-mono bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100">
                          <Check className="w-3.5 h-3.5" />
                          <span>GPS Pin Secured: Lat {gpsCoords.lat.toFixed(5)}, Lng {gpsCoords.lng.toFixed(5)}</span>
                        </div>
                      )}

                      {/* DYNAMIC TRANSIT & CANCELLATION GUARANTEE INFO BOX */}
                      <div className="bg-brand-50 border border-brand-100 rounded-2xl p-5 shadow-inner">
                        <div className="flex items-center justify-between border-b border-brand-100 pb-3 mb-4">
                          <div className="flex items-center gap-2">
                            <Compass className="w-5 h-5 text-brand-600 animate-spin-slow" />
                            <span className="font-display font-bold text-sm text-brand-900">
                              Mobilization & Travel Details
                            </span>
                          </div>
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                            withinRadius 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {withinRadius ? '25km Primary Zone' : 'Extended Service Zone'}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div className="bg-white/60 rounded-xl p-2.5 border border-brand-100/50">
                            <p className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">Distance</p>
                            <p className="text-lg font-display font-black text-brand-950 mt-0.5">{distance} km</p>
                          </div>
                          <div className="bg-white/60 rounded-xl p-2.5 border border-brand-100/50">
                            <p className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">Est. Transit</p>
                            <p className="text-lg font-display font-black text-brand-950 mt-0.5">~{estimatedDuration}m</p>
                          </div>
                          <div className="bg-white/60 rounded-xl p-2.5 border border-brand-100/50">
                            <p className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">Booking Cost</p>
                            <p className="text-lg font-display font-black text-emerald-600 mt-0.5">KES 0</p>
                          </div>
                        </div>

                        <div className="mt-4 flex gap-2.5 text-xs text-brand-800 leading-relaxed font-sans">
                          <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                          <p>
                            <strong>No Upfront Charges:</strong> Booking is 100% free with no prepaid commitment required! Standard charges apply only after the work is successfully completed on site.
                          </p>
                        </div>
                      </div>

                      {/* CANCELLATION AGREEMENT EXPLANATORY SECTION */}
                      <div className="border border-brand-100 bg-white rounded-2xl overflow-hidden shadow-xs">
                        <div className="bg-rose-50/50 border-b border-rose-100 px-4 py-3 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></div>
                            <span className="font-sans font-bold text-xs text-rose-800 uppercase tracking-wider">
                              Cancellation & Late Turn-Away Policy
                            </span>
                          </div>
                        </div>

                        <div className="p-4 space-y-3 text-xs leading-relaxed text-gray-600">
                          <p>
                            To protect our plumbing experts from wasted fuel, transport costs, and lost time when they travel to a location only to be turned away, we enforce a standard <strong>KES {cancellationFee} Cancellation Fee</strong>.
                          </p>
                          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex flex-col gap-1.5 font-mono text-[11px] text-gray-700">
                            <div className="flex justify-between">
                              <span>• Plumber Dispatched & Completes Work:</span>
                              <strong className="text-emerald-600 font-bold">KES 0 Cancellation Fee</strong>
                            </div>
                            <div className="flex justify-between">
                              <span>• Cancelled after plumber arrives on-site:</span>
                              <strong className="text-rose-600 font-bold">KES {cancellationFee} Cancellation Fee</strong>
                            </div>
                          </div>
                          <p className="text-[10px] text-gray-400">
                            * By submitting your booking, you bind your phone number to a direct agreement to pay KES {cancellationFee} if you refuse service or cancel after technician arrival.
                          </p>
                        </div>
                      </div>

                      {/* Description Details */}
                      <div>
                        <label className="block text-xs font-bold text-gray-400 font-mono uppercase tracking-wider mb-2">
                          Details of your Request & Emergency Site Info
                        </label>
                        <textarea
                          rows={3}
                          value={formData.details}
                          onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                          placeholder="Describe the leak, burst pipe, or installation so we prepare the correct equipment and spare parts."
                          className="w-full bg-gray-50/50 border border-gray-200 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 text-gray-800 font-sans px-4 py-3 rounded-xl text-sm transition-all resize-none"
                        ></textarea>
                      </div>

                      {/* Terms Acceptance checkbox */}
                      <label className={`flex items-start gap-3 select-none cursor-pointer p-3 rounded-xl border transition-all ${
                        attemptedSubmit && !agreedToTerms 
                          ? 'bg-rose-50 border-rose-300 text-rose-900 animate-[shake_0.3s_ease-in-out]' 
                          : 'bg-transparent border-transparent text-gray-500 hover:bg-gray-50'
                      }`}>
                        <input
                          type="checkbox"
                          checked={agreedToTerms}
                          onChange={(e) => {
                            setAgreedToTerms(e.target.checked);
                            if (e.target.checked) {
                              setAttemptedSubmit(false);
                            }
                          }}
                          className={`mt-1 w-4 h-4 rounded cursor-pointer transition-all ${
                            attemptedSubmit && !agreedToTerms 
                              ? 'accent-rose-600 outline-none ring-2 ring-rose-500 border-rose-500' 
                              : 'accent-brand-600 border-gray-300'
                          }`}
                        />
                        <span className={`text-xs leading-normal transition-colors ${
                          attemptedSubmit && !agreedToTerms ? 'text-rose-800 font-medium' : 'text-gray-500'
                        }`}>
                          I agree to the <strong>KES {cancellationFee} Cancellation / Late Turn-Away Fee</strong>. I understand that this fee is <strong>KES 0</strong> if the repair is completed, and only applies if I cancel the service or turn away the technician after they arrive at my premises. *
                        </span>
                      </label>

                      {/* Submit button */}
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-4 bg-gradient-to-r from-brand-600 via-brand-700 to-pink-600 hover:from-brand-500 hover:to-pink-500 active:scale-[0.98] disabled:opacity-50 text-white font-sans font-bold rounded-xl shadow-lg shadow-brand-600/15 hover:shadow-brand-600/30 flex items-center justify-center gap-2 transition-all duration-300"
                        id="contact-submit-button"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            <span>Securing Technician Dispatch...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4 fill-white" />
                            <span>Confirm Secure Booking</span>
                          </>
                        )}
                      </button>
                    </form>
                  </motion.div>
                ) : (
                  // Super Premium interactive success state!
                  <motion.div
                    key="form-success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-8"
                  >
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mx-auto mb-6">
                      <CheckCircle className="w-10 h-10 fill-emerald-100" />
                    </div>
                    
                    <h3 className="font-display font-bold text-2xl text-gray-900 tracking-tight mb-2">
                      Dispatch Ticket Locked!
                    </h3>
                    <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600 font-mono mb-4">
                      Technician Dispatch Queue Active
                    </p>

                    <div className="bg-emerald-50/60 max-w-md mx-auto p-5 rounded-2xl border border-emerald-100 text-left mb-6 text-sm text-gray-700 font-sans space-y-2">
                      <p className="flex justify-between"><span><strong>Ticket ID:</strong></span> <span className="font-mono text-emerald-700 font-bold">{currentTicketId}</span></p>
                      <p><strong>Customer:</strong> {formData.name}</p>
                      <p><strong>Phone:</strong> {formData.phone}</p>
                      <p><strong>Requested Work:</strong> {formData.serviceType}</p>
                      <p><strong>Destination:</strong> {gpsCoords ? 'GPS Pin Location' : isCustomLocation ? customLocationName : selectedZone} ({distance} km)</p>
                      <p><strong>Cancellation Policy:</strong> KES {cancellationFee} Late Fee Agreed</p>
                      <div className="w-full h-px bg-emerald-100 my-3"></div>
                      <p className="text-xs text-emerald-800 leading-relaxed font-semibold">
                        ✓ Your official PDF Dispatch Ticket has been downloaded to your device for your own records.
                        <span className="block mt-1.5 font-bold text-emerald-900">
                          Please click "Open WhatsApp Support" below to send your pre-filled digital ticket instantly to finalize your dispatch!
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 max-w-md mx-auto">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#25D366] hover:bg-[#20ba5a] active:scale-95 text-white font-sans font-bold text-sm rounded-xl shadow-lg shadow-[#25D366]/20 transition-all duration-200 w-full"
                        >
                          <MessageCircle className="w-5 h-5 fill-white" />
                          Open WhatsApp Support
                        </a>

                        <button
                          onClick={() => handleDownloadPDF()}
                          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-sans font-bold text-sm rounded-xl shadow-lg shadow-slate-900/10 transition-all duration-200 w-full"
                        >
                          <FileText className="w-5 h-5" />
                          Download PDF again
                        </button>
                      </div>

                      <button
                        onClick={() => {
                          setSubmitSuccess(false);
                          setFormData({
                            name: '',
                            phone: '',
                            email: '',
                            serviceType: 'Emergency Plumbing',
                            urgency: 'Immediate (Emergency)',
                            details: '',
                          });
                          setSelectedZone('Roysambu');
                          setIsCustomLocation(false);
                          setGpsCoords(null);
                          setAgreedToTerms(false);
                          setWhatsappUrl('');
                        }}
                        className="px-6 py-3 bg-gray-100 hover:bg-gray-200 active:scale-95 font-sans font-semibold text-sm text-gray-700 rounded-xl transition-all w-full"
                      >
                        Book New Location
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

          </div>

        </div>
      </section>
    </>
  );
}

