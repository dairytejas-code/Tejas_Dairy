import React, { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CreditCard,
  CheckCircle2,
  Eye,
  Download,
  X,
  Loader2,
  Share2,
  Droplets,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";

/* ─── Helper: Auto-calculate Standard Dairy Billing Cycles (1-10, 11-20, 21-EOM) ─── */
const getDairyCycle = () => {
  const d = new Date();
  const date = d.getDate();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");

  let from, to;
  if (date <= 10) {
    from = `${year}-${month}-01`;
    to = `${year}-${month}-10`;
  } else if (date <= 20) {
    from = `${year}-${month}-11`;
    to = `${year}-${month}-20`;
  } else {
    from = `${year}-${month}-21`;
    const lastDay = new Date(year, d.getMonth() + 1, 0).getDate();
    to = `${year}-${month}-${String(lastDay).padStart(2, "0")}`;
  }
  return { from, to };
};

/* ─── Light Theme PDF Generation Helper ─── */
const buildPDF = async (
  selectedClient,
  groupedData,
  totalVolume,
  totalAmount,
  from,
  to,
) => {
  const jsPDF = (await import("jspdf")).default;
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const todayStr = new Date().toISOString().split("T")[0];

  // Watermark (Very faint)
  doc.setTextColor(248, 250, 252);
  doc.setFontSize(60);
  doc.setFont("helvetica", "bold");
  doc.text("TEJAS DAIRY", 105, 155, { align: "center", angle: 45 });

  // Header band (Light gray)
  doc.setFillColor(245, 245, 245);
  doc.rect(0, 0, 210, 22, "F");

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(13, 27, 42); // Navy text
  doc.text("TEJAS DAIRY", 105, 10, { align: "center" });

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139); // Slate text
  doc.text("Authorized Milk Collection Statement", 105, 15, {
    align: "center",
  });

  doc.setTextColor(51, 65, 85);
  doc.setFontSize(8);
  doc.text(
    "Building No 386/2, Makanur Main Road, Near Sri Nandi Medicals",
    105,
    28,
    { align: "center" },
  );
  doc.text(
    "Makanur, Haveri Dist, Karnataka — 581123  |  GSTIN: 29GFIPB3620A1ZY",
    105,
    33,
    { align: "center" },
  );

  // Soft Gold Divider
  doc.setDrawColor(200, 137, 28);
  doc.setLineWidth(0.5);
  doc.line(14, 38, 196, 38);

  // Client Details
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(13, 27, 42);
  doc.text(`Client: ${selectedClient.name}`, 14, 45);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Serial ID: ${selectedClient.serialId}`, 14, 51);
  doc.text(`Period: ${from}  to  ${to}`, 14, 57);

  doc.text(
    `Bank A/C: ${selectedClient.bankAccount || "Not Provided"}`,
    120,
    45,
  );
  doc.text(`IFSC: ${selectedClient.ifsc || "Not Provided"}`, 120, 51);
  doc.text(`Generated On: ${todayStr}`, 120, 57);

  // Light gray divider
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(14, 62, 196, 62);

  const tableBody = [];
  groupedData.forEach((row) => {
    if (row.AM) {
      tableBody.push([
        {
          content: row.date,
          rowSpan: row.AM && row.PM ? 2 : 1,
          styles: {
            valign: "middle",
            fontStyle: "bold",
            textColor: [13, 27, 42],
          },
        },
        "AM",
        row.AM.kgs?.toFixed(1) ?? "-",
        row.AM.ltrs.toFixed(1),
        row.AM.fat.toFixed(1),
        row.AM.snf.toFixed(1),
        row.AM.rate.toFixed(2),
        {
          content: row.AM.amount.toFixed(2),
          styles: { fontStyle: "bold", textColor: [13, 27, 42] },
        },
      ]);
    }
    if (row.PM) {
      const pmRow = [
        "PM",
        row.PM.kgs?.toFixed(1) ?? "-",
        row.PM.ltrs.toFixed(1),
        row.PM.fat.toFixed(1),
        row.PM.snf.toFixed(1),
        row.PM.rate.toFixed(2),
        {
          content: row.PM.amount.toFixed(2),
          styles: { fontStyle: "bold", textColor: [13, 27, 42] },
        },
      ];
      if (!row.AM)
        pmRow.unshift({
          content: row.date,
          styles: { fontStyle: "bold", textColor: [13, 27, 42] },
        });
      tableBody.push(pmRow);
    }
  });

  autoTable(doc, {
    startY: 66,
    head: [
      [
        "Date",
        "Shift",
        "Kgs",
        "Ltrs",
        "Fat%",
        "SNF%",
        "Rate (Rs)",
        "Amount (Rs)",
      ],
    ],
    body: tableBody,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 9,
      halign: "center",
      cellPadding: 3,
      lineColor: [226, 232, 240], // Light border
      textColor: [51, 65, 85], // Dark slate text
    },
    headStyles: {
      fillColor: [241, 245, 249], // Very light slate gray header
      textColor: [13, 27, 42], // Navy text
      fontStyle: "bold",
      lineWidth: 0.1,
    },
    alternateRowStyles: { fillColor: [250, 250, 250] }, // Barely visible alternate row
    columnStyles: { 0: { halign: "left" }, 7: { halign: "right" } },
  });

  const finalY = doc.lastAutoTable.finalY + 8;

  // Footer Summary Box (Light Theme)
  doc.setDrawColor(200, 137, 28); // Gold border
  doc.setLineWidth(0.5);
  doc.setFillColor(255, 250, 240); // Very light gold background
  doc.roundedRect(14, finalY, 182, 20, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(13, 27, 42); // Navy
  doc.text(`Total Volume: ${totalVolume.toFixed(1)} Litres`, 20, finalY + 8);

  doc.setFontSize(12);
  doc.setTextColor(200, 137, 28); // Gold
  doc.text(`Total Amount: Rs. ${totalAmount.toFixed(2)}`, 20, finalY + 14);

  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(100, 116, 139);
  doc.text("Thank you for your partnership — Tejas Dairy", 190, finalY + 12, {
    align: "right",
  });

  return doc;
};

/* ─── WhatsApp message builder ─── */
const buildWhatsAppMsg = (
  selectedClient,
  from,
  to,
  totalVolume,
  totalAmount,
  allPaid,
) => {
  const name = selectedClient?.name || "";
  const id = selectedClient?.serialId || "";
  return `*ತೇಜಸ್ ಡೈರಿ — TEJAS DAIRY*\n\nನಮಸ್ಕಾರ ${name} ಅವರೇ 🙏\n\n*🥛 ಹಾಲಿನ ಬಿಲ್ | Milk Bill*\n━━━━━━━━━━━━━━━━━\n*Client ID:* ${id}\n*ಅವಧಿ:* ${from} → ${to}\n\n*ಒಟ್ಟು ಹಾಲು:* ${totalVolume.toFixed(1)} Litres\n*ಒಟ್ಟು ಮೊತ್ತ:* ₹${totalAmount.toFixed(2)}\n*ಸ್ಥಿತಿ:* ${allPaid ? "✅ ಪಾವತಿ ಆಗಿದೆ (Paid)" : "⏳ ಬಾಕಿ ಇದೆ (Pending)"}\n━━━━━━━━━━━━━━━━━\nಧನ್ಯವಾದಗಳು | Thank you 🙏\n\n— *Tejas Dairy, Makanur*`;
};

const TH =
  "px-3 py-2.5 text-[9px] font-black uppercase tracking-[0.12em] text-[#8A9BB0] text-center border-r border-[#F5F0E8] bg-[#F7F4EF] last:border-r-0";
const TD =
  "px-3 py-2 text-[12px] font-medium text-[#4A5B70] text-center border-r border-[#F5F0E8] font-mono last:border-r-0";

const PaymentBilling = ({
  selectedFarmer: selectedClient,
  entries, // Used to push global updates on Mark Paid
  setEntries,
}) => {
  const { axios, apiRequest, toast } = useAppContext();

  // Initialize with the standard dairy cycle (e.g., 1st-10th, 11th-20th)
  const initialCycle = getDairyCycle();
  const [dateMode, setDateMode] = useState("TEN_DAYS");
  const [from, setFrom] = useState(initialCycle.from);
  const [to, setTo] = useState(initialCycle.to);

  // Local state exclusively for fetching and displaying the ledger
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [isFetchingLedger, setIsFetchingLedger] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [isMarkingPaid, setIsMarkingPaid] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const handleTenDays = () => {
    setDateMode("TEN_DAYS");
    const { from: cycleFrom, to: cycleTo } = getDairyCycle();
    setFrom(cycleFrom);
    setTo(cycleTo);
  };

  // ==========================================
  // AUTO-FETCH LEDGER DATA ON OPEN OR DATE CHANGE
  // ==========================================
  useEffect(() => {
    const fetchLedgerData = async () => {
      if (!selectedClient) {
        setLedgerEntries([]);
        return;
      }

      setIsFetchingLedger(true);
      try {
        const cId = selectedClient.id || selectedClient._id;
        const response = await axios.get(`/api/owner/entries`, {
          params: {
            clientId: cId,
            startDate: from,
            endDate: to,
          },
        });

        if (response.data.success) {
          setLedgerEntries(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch billing ledger:", error);
        toast.error("Failed to load billing records.");
      } finally {
        setIsFetchingLedger(false);
      }
    };

    fetchLedgerData();
  }, [selectedClient, from, to, axios, toast]);

  // Derive grouped data, totals, and paid status directly from the fetched ledger
  const { groupedData, totalAmount, allPaid, totalVolume } = useMemo(() => {
    if (!selectedClient || ledgerEntries.length === 0)
      return {
        groupedData: [],
        totalAmount: 0,
        allPaid: false,
        totalVolume: 0,
      };

    const groups = {};
    ledgerEntries.forEach((e) => {
      if (!groups[e.date])
        groups[e.date] = { date: e.date, AM: null, PM: null };
      groups[e.date][e.shift] = e;
    });

    const arr = Object.values(groups).sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    const total = ledgerEntries.reduce((s, e) => s + e.amount, 0);
    const vol = ledgerEntries.reduce((s, e) => s + e.ltrs, 0);
    const paid = ledgerEntries.length > 0 && ledgerEntries.every((e) => e.paid);

    return {
      groupedData: arr,
      totalAmount: total,
      allPaid: paid,
      totalVolume: vol,
    };
  }, [selectedClient, ledgerEntries]);

  /* ── Mark Paid ── */
  const handleMarkPaid = async () => {
    if (allPaid || totalAmount === 0 || !selectedClient) return;
    setIsMarkingPaid(true);
    const cId = selectedClient.id || selectedClient._id;

    try {
      const res = await apiRequest("PUT", "/api/owner/entries/mark-paid", {
        clientId: cId,
        startDate: from,
        endDate: to,
      });

      if (res.success) {
        // 1. Update Local Table visually
        setLedgerEntries((prev) => prev.map((e) => ({ ...e, paid: true })));

        // 2. Update Global App entries (so Dashboard updates instantly)
        setEntries((prev) =>
          prev.map((e) => {
            const eId = e.clientId || e.farmerId;
            if (eId === cId && e.date >= from && e.date <= to)
              return { ...e, paid: true };
            return e;
          }),
        );
        toast.success(res.message || "Marked as paid!");
      }
    } catch {
      /* toast handled by apiRequest */
    } finally {
      setIsMarkingPaid(false);
    }
  };

  /* ── PDF generation ── */
  const generateAndCachePDF = useCallback(async () => {
    if (!selectedClient || groupedData.length === 0) return null;
    setIsGeneratingPDF(true);
    try {
      const doc = await buildPDF(
        selectedClient,
        groupedData,
        totalVolume,
        totalAmount,
        from,
        to,
      );
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      setPdfDoc(doc);
      return { doc, blob };
    } catch (err) {
      console.error("PDF generation failed:", err);
      toast.error("PDF generation failed.");
      return null;
    } finally {
      setIsGeneratingPDF(false);
    }
  }, [selectedClient, groupedData, totalVolume, totalAmount, from, to]);

  const handlePreview = async () => {
    const result = await generateAndCachePDF();
    if (result) setPreviewOpen(true);
  };

  const handleDownload = async () => {
    const result = await generateAndCachePDF();
    if (result) {
      result.doc.save(
        `TejasDairy_Bill_${selectedClient.name}_${from}_${to}.pdf`,
      );
    }
  };

  /* ── Direct WhatsApp Document Share ── */
  const handleWhatsAppShare = async () => {
    if (!selectedClient) return;

    let phone = (
      selectedClient?.whatsapp ||
      selectedClient?.phone ||
      ""
    ).replace(/\D/g, "");

    if (!phone) {
      toast.error("No phone number found for this client.");
      return;
    }
    if (phone.length === 10) phone = "91" + phone;

    const msg = buildWhatsAppMsg(
      selectedClient,
      from,
      to,
      totalVolume,
      totalAmount,
      allPaid,
    );

    setIsGeneratingPDF(true);
    try {
      const doc = await buildPDF(
        selectedClient,
        groupedData,
        totalVolume,
        totalAmount,
        from,
        to,
      );
      const blob = doc.output("blob");
      const fileName = `TejasDairy_Bill_${selectedClient.name.replace(/\s+/g, "_")}.pdf`;
      const file = new File([blob], fileName, { type: "application/pdf" });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: `Tejas Dairy Bill — ${selectedClient.name}`,
            text: msg,
            files: [file],
          });
          toast.success("Shared successfully!");
          return;
        } catch (err) {
          if (err.name === "AbortError") return;
        }
      }

      doc.save(fileName);
      toast.success("PDF downloaded! Opening WhatsApp...", { duration: 2500 });
      setTimeout(() => {
        window.open(
          `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,
          "_blank",
        );
      }, 1000);
    } catch (err) {
      console.error("WhatsApp share failed:", err);
      toast.error("Failed to generate bill for sharing.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const isActionDisabled =
    totalAmount === 0 || isGeneratingPDF || !selectedClient || isFetchingLedger;

  return (
    <>
      <div className="bg-white rounded-3xl border border-[#E8E0D0] shadow-[0_4px_20px_rgba(9,22,41,0.07)] h-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#F5F0E8] bg-[#F7F4EF] shrink-0">
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-[8px] flex items-center justify-center"
              style={{ background: "#F0F7F3", border: "1px solid #B5DDCA" }}
            >
              <CreditCard size={12} color="#166B4D" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-[0.1em] text-[#0D1B2A]">
              Billing Ledger
            </span>
          </div>
          <div className="flex gap-1.5">
            {[
              ["TEN_DAYS", "Billing Cycle"],
              ["CUSTOM", "Custom"],
            ].map(([mode, label]) => (
              <button
                key={mode}
                onClick={
                  mode === "TEN_DAYS"
                    ? handleTenDays
                    : () => setDateMode("CUSTOM")
                }
                className="px-3 py-1.5 rounded-[9px] text-[10px] font-black uppercase tracking-wide cursor-pointer transition-all border"
                style={{
                  fontFamily: "'Sora', system-ui, sans-serif",
                  background: dateMode === mode ? "#0D1B2A" : "#fff",
                  color: dateMode === mode ? "#FAFAF5" : "#8A9BB0",
                  borderColor: dateMode === mode ? "transparent" : "#E8E0D0",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Pickers */}
        <AnimatePresence>
          {dateMode === "CUSTOM" && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex gap-3 px-4 py-2.5 border-b border-[#F5F0E8] bg-[#FAFAF5]">
                {[
                  ["From", from, setFrom],
                  ["To", to, setTo],
                ].map(([label, val, setter]) => (
                  <div key={label} className="flex-1">
                    <div className="text-[9px] font-black uppercase tracking-[0.1em] text-[#8A9BB0] mb-1">
                      {label}
                    </div>
                    <input
                      type="date"
                      value={val}
                      onChange={(e) => setter(e.target.value)}
                      className="w-full border border-[#E8E0D0] rounded-[9px] px-2.5 py-1.5 text-[12px] font-semibold font-mono text-[#0D1B2A] bg-white outline-none focus:border-[#C8891C] transition-colors"
                    />
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Table & Loader Area */}
        <div className="flex-1 overflow-auto relative">
          <table className="w-full border-collapse" style={{ minWidth: 460 }}>
            <thead className="sticky top-0 z-10">
              <tr>
                {[
                  "Date",
                  "Shift",
                  "Litres",
                  "Fat %",
                  "SNF %",
                  "Rate",
                  "Amount",
                ].map((h) => (
                  <th key={h} className={TH}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* If fetching data, show beautiful inline loader */}
              {isFetchingLedger ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center bg-white">
                    <div className="flex flex-col items-center justify-center">
                      <Loader2
                        size={28}
                        className="animate-spin text-[#C8891C] mb-3"
                      />
                      <span className="text-[11px] font-bold uppercase tracking-widest text-navy-900">
                        Fetching Billing Data...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : groupedData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center bg-white">
                    <div className="flex flex-col items-center gap-2 text-[#C8B99A]">
                      <Droplets size={24} />
                      <span className="text-[12px] font-medium">
                        {selectedClient
                          ? "No records found for this period."
                          : "Select a client to view billing."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                groupedData.map((day, idx) => {
                  const rowSpan = day.AM && day.PM ? 2 : 1;
                  return (
                    <React.Fragment key={idx}>
                      {day.AM && (
                        <tr className="hover:bg-[#FDFBF8] border-b border-[#F5F0E8] transition-colors">
                          <td
                            rowSpan={rowSpan}
                            className={`${TD} font-black text-[#0D1B2A] align-middle bg-white`}
                          >
                            {day.date}
                          </td>
                          <td
                            className={`${TD} font-black`}
                            style={{ color: "#A86D15", background: "#FDF8EC" }}
                          >
                            AM
                          </td>
                          <td className={TD}>{day.AM.ltrs.toFixed(1)}</td>
                          <td className={TD}>{day.AM.fat.toFixed(1)}</td>
                          <td className={TD}>{day.AM.snf.toFixed(1)}</td>
                          <td className={TD}>₹{day.AM.rate.toFixed(2)}</td>
                          <td className={`${TD} font-black text-[#0D1B2A]`}>
                            ₹{day.AM.amount.toFixed(2)}
                          </td>
                        </tr>
                      )}
                      {day.PM && (
                        <tr className="hover:bg-[#FDFBF8] border-b border-[#F5F0E8] transition-colors">
                          {!day.AM && (
                            <td className={`${TD} font-black text-[#0D1B2A]`}>
                              {day.date}
                            </td>
                          )}
                          <td
                            className={`${TD} font-black`}
                            style={{ color: "#2D4A6A", background: "#F0F4F8" }}
                          >
                            PM
                          </td>
                          <td className={TD}>{day.PM.ltrs.toFixed(1)}</td>
                          <td className={TD}>{day.PM.fat.toFixed(1)}</td>
                          <td className={TD}>{day.PM.snf.toFixed(1)}</td>
                          <td className={TD}>₹{day.PM.rate.toFixed(2)}</td>
                          <td className={`${TD} font-black text-[#0D1B2A]`}>
                            ₹{day.PM.amount.toFixed(2)}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Summary Row */}
        {!isFetchingLedger && groupedData.length > 0 && (
          <div className="flex items-center justify-between px-4 py-2 bg-[#F7F4EF] border-t border-[#E8E0D0] text-[11px] font-bold text-[#8A9BB0] shrink-0">
            <span>
              {groupedData.length} day(s) ·{" "}
              {groupedData.filter((d) => d.AM).length +
                groupedData.filter((d) => d.PM).length}{" "}
              sessions
            </span>
            <span className="font-mono text-[#0D1B2A]">
              {totalVolume.toFixed(1)} L total
            </span>
          </div>
        )}

        {/* Action Bar */}
        <div className="flex items-center gap-2 px-3 py-3 border-t border-[#F5F0E8] bg-[#F7F4EF] shrink-0 flex-wrap">
          {/* Total */}
          <div
            className="flex-1 min-w-0 rounded-[13px] px-3.5 py-2.5 flex justify-between items-center"
            style={{ background: "#0D1B2A" }}
          >
            <span className="text-[9px] font-black uppercase tracking-[0.12em] text-white/40">
              Total Due
            </span>
            <span
              className="font-mono font-black text-lg leading-none"
              style={{ color: "#E3A32E" }}
            >
              ₹{totalAmount.toFixed(2)}
            </span>
          </div>

          {/* Mark Paid */}
          <motion.button
            whileTap={{ scale: isMarkingPaid || allPaid ? 1 : 0.96 }}
            onClick={handleMarkPaid}
            disabled={
              allPaid ||
              totalAmount === 0 ||
              isMarkingPaid ||
              !selectedClient ||
              isFetchingLedger
            }
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-[13px] cursor-pointer text-[11px] font-black uppercase tracking-wide transition-all disabled:opacity-70 disabled:cursor-not-allowed border-none"
            style={{
              fontFamily: "'Sora', system-ui, sans-serif",
              background: allPaid ? "#F0F7F3" : "#166B4D",
              color: allPaid ? "#43A67F" : "#fff",
              border: allPaid ? "1px solid #B5DDCA" : "none",
              boxShadow:
                allPaid || isMarkingPaid || !selectedClient || isFetchingLedger
                  ? "none"
                  : "0 4px 14px rgba(22,107,77,0.3)",
            }}
          >
            {isMarkingPaid ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <CheckCircle2 size={13} />
            )}
            <span className="hidden sm:inline">
              {isMarkingPaid
                ? "Updating..."
                : allPaid
                  ? "Cleared"
                  : "Mark Paid"}
            </span>
          </motion.button>

          {/* Preview */}
          <motion.button
            whileTap={{ scale: isActionDisabled ? 1 : 0.96 }}
            onClick={handlePreview}
            disabled={isActionDisabled}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-[13px] cursor-pointer text-[11px] font-black uppercase tracking-wide transition-all border-none disabled:opacity-40"
            style={{
              fontFamily: "'Sora', system-ui, sans-serif",
              background: "#0D1B2A",
              color: "#FAFAF5",
              boxShadow: isActionDisabled
                ? "none"
                : "0 4px 12px rgba(9,22,41,0.22)",
            }}
          >
            {isGeneratingPDF ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Eye size={13} />
            )}
            <span className="hidden sm:inline">Preview</span>
          </motion.button>

          {/* WhatsApp Share */}
          <motion.button
            whileTap={{ scale: isActionDisabled ? 1 : 0.96 }}
            onClick={handleWhatsAppShare}
            disabled={isActionDisabled}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-[13px] cursor-pointer text-[11px] font-black uppercase tracking-wide transition-all border-none disabled:opacity-40"
            style={{
              fontFamily: "'Sora', system-ui, sans-serif",
              background: isGeneratingPDF ? "#1a8a4a" : "#25D366",
              color: "#fff",
              boxShadow: isActionDisabled
                ? "none"
                : "0 4px 14px rgba(37,211,102,0.3)",
            }}
          >
            {isGeneratingPDF ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Share2 size={13} />
            )}
            <span className="hidden sm:inline">
              {isGeneratingPDF ? "Preparing..." : "Share Bill"}
            </span>
          </motion.button>
        </div>
      </div>

      {/* ── PDF Preview Modal ── */}
      <AnimatePresence>
        {previewOpen && pdfUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{
              background: "rgba(9,22,41,0.6)",
              backdropFilter: "blur(6px)",
            }}
            onClick={(e) =>
              e.target === e.currentTarget && setPreviewOpen(false)
            }
          >
            <motion.div
              initial={{ scale: 0.93, y: 24 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.93, y: 24 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className="bg-white rounded-3xl w-full max-w-3xl flex flex-col border border-[#E8E0D0] shadow-[0_32px_80px_rgba(9,22,41,0.35)]"
              style={{ height: "88vh", maxHeight: "88vh" }}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#F5F0E8] bg-[#F7F4EF] shrink-0 rounded-t-3xl">
                <div>
                  <div
                    className="font-black text-lg text-[#0D1B2A]"
                    style={{ fontFamily: "'DM Serif Display', Georgia, serif" }}
                  >
                    Bill Preview
                  </div>
                  <div className="text-[10px] text-[#8A9BB0] font-medium mt-0.5">
                    {selectedClient?.name} · {from} → {to}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={handleWhatsAppShare}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border-none cursor-pointer text-[11px] font-black"
                    style={{
                      background: "#25D366",
                      color: "#fff",
                      boxShadow: "0 4px 14px rgba(37,211,102,0.3)",
                      fontFamily: "'Sora', system-ui",
                    }}
                  >
                    <Share2 size={12} /> Share
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={handleDownload}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border-none cursor-pointer text-[11px] font-black"
                    style={{
                      background: "#0D1B2A",
                      color: "#FAFAF5",
                      fontFamily: "'Sora', system-ui",
                    }}
                  >
                    <Download size={12} /> Download
                  </motion.button>
                  <button
                    onClick={() => setPreviewOpen(false)}
                    className="w-9 h-9 rounded-[10px] border border-[#E8E0D0] bg-white cursor-pointer flex items-center justify-center hover:bg-[#F5F0E8] transition-colors"
                  >
                    <X size={14} color="#8A9BB0" />
                  </button>
                </div>
              </div>
              <div
                className="flex-1 p-3 bg-[#E8E4DE] overflow-hidden"
                style={{ minHeight: 0 }}
              >
                <iframe
                  src={pdfUrl}
                  title="Bill Preview"
                  className="w-full h-full rounded-xl border border-[#E8E0D0] bg-white"
                  style={{ display: "block" }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default PaymentBilling;
