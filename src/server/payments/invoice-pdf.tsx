import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { BillingLegal } from "@/server/payments/invoice-types";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  title: { fontSize: 18, marginBottom: 16, fontFamily: "Helvetica-Bold" },
  section: { marginBottom: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  muted: { color: "#555555" },
  bold: { fontFamily: "Helvetica-Bold" },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#cccccc",
    paddingBottom: 4,
    marginTop: 16,
    marginBottom: 8,
  },
  colDesc: { width: "55%" },
  colMeans: { width: "25%" },
  colAmount: { width: "20%", textAlign: "right" },
  totals: { marginTop: 16, alignItems: "flex-end" },
  footer: { marginTop: 40, fontSize: 8, color: "#666666" },
});

export type InvoicePdfProps = {
  number: string;
  issuedAtLabel: string;
  legal: BillingLegal;
  clientName: string;
  clientEmail: string;
  clientAddress: string | null;
  lineDescription: string;
  meansFr: string;
  amountHt: number;
  amountVat: number;
  amountTtc: number;
  vatRate: number;
  currency: string;
  amountTtcFormatted: string;
  amountHtFormatted: string;
  amountVatFormatted: string;
};

export function InvoicePdfDocument(props: InvoicePdfProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Facture {props.number}</Text>

        <View style={styles.section}>
          <Text style={styles.bold}>{props.legal.companyName}</Text>
          <Text style={styles.muted}>{props.legal.address}</Text>
          <Text style={styles.muted}>
            {props.legal.city}, {props.legal.country}
          </Text>
          <Text style={styles.muted}>{props.legal.email}</Text>
          {props.legal.niu ? <Text style={styles.muted}>NIU : {props.legal.niu}</Text> : null}
          {props.legal.rccm ? <Text style={styles.muted}>RCCM : {props.legal.rccm}</Text> : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.bold}>Client</Text>
          <Text>{props.clientName}</Text>
          <Text style={styles.muted}>{props.clientEmail}</Text>
          {props.clientAddress ? <Text style={styles.muted}>{props.clientAddress}</Text> : null}
        </View>

        <View style={styles.row}>
          <Text>Date d&apos;émission</Text>
          <Text>{props.issuedAtLabel}</Text>
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.colDesc, styles.bold]}>Désignation</Text>
          <Text style={[styles.colMeans, styles.bold]}>Moyen</Text>
          <Text style={[styles.colAmount, styles.bold]}>Montant</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.colDesc}>{props.lineDescription}</Text>
          <Text style={styles.colMeans}>{props.meansFr}</Text>
          <Text style={styles.colAmount}>{props.amountTtcFormatted}</Text>
        </View>

        <View style={styles.totals}>
          {props.vatRate > 0 ? (
            <>
              <Text>HT : {props.amountHtFormatted}</Text>
              <Text>
                TVA ({props.vatRate} %) : {props.amountVatFormatted}
              </Text>
            </>
          ) : null}
          <Text style={styles.bold}>TTC : {props.amountTtcFormatted}</Text>
          <Text style={styles.muted}>{props.currency}</Text>
        </View>

        <Text style={styles.footer}>
          Document généré automatiquement par AFRIKVITAE. L&apos;abonnement ne garantit ni entretien
          ni recrutement.
        </Text>
      </Page>
    </Document>
  );
}
