using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Reports;

public class PdfReportGenerator : IReportFileGenerator
{
    private const string DateTimeFormat = "yyyy-MM-dd HH:mm";
    private const string BrandColor = "#0D47A1";

    private static readonly string[] Headers =
    [
        "Reference", "Customer", "Truck", "Driver",
        "Planned Start", "Expected Arrival", "Started At", "Delivered At",
        "Distance (km)", "Alerts", "Status"
    ];

    private static readonly float[] ColumnWidths = [1.3f, 2.2f, 1f, 1.5f, 1.4f, 1.4f, 1.4f, 1.4f, 1f, 0.6f, 1.1f];

    public ReportFormat Format => ReportFormat.Pdf;

    public ReportFileDto Generate(List<TripReportRowDto> rows, DateOnly from, DateOnly to)
    {
        var content = Document.Create(document =>
        {
            document.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(20);
                page.DefaultTextStyle(text => text.FontSize(8));

                page.Header().Column(column =>
                {
                    column.Item().Row(row =>
                    {
                        row.RelativeItem().Column(left =>
                        {
                            left.Item().Text("TruckTrack").FontSize(10).SemiBold().FontColor(BrandColor);
                            left.Item().Text("Trip Report").FontSize(20).Bold().FontColor(BrandColor);
                        });

                        row.ConstantItem(220).Column(right =>
                        {
                            right.Item().AlignRight().Text($"Period: {from:yyyy-MM-dd} to {to:yyyy-MM-dd}").FontSize(9);
                            right.Item().AlignRight().Text($"Trips: {rows.Count}").FontSize(9);
                            right.Item().AlignRight().Text($"Generated: {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC").FontSize(9).FontColor(Colors.Grey.Darken1);
                        });
                    });

                    column.Item().PaddingTop(6).LineHorizontal(2).LineColor(BrandColor);
                    column.Item().PaddingTop(4).Text("All times are in UTC.").FontSize(8).Italic().FontColor(Colors.Grey.Darken1);
                });

                page.Content().PaddingTop(10).Column(column =>
                {
                    if (rows.Count == 0)
                    {
                        column.Item().Text("No trips in this period.");
                        return;
                    }

                    column.Item().Table(table =>
                    {
                        table.ColumnsDefinition(columns =>
                        {
                            foreach (var width in ColumnWidths)
                                columns.RelativeColumn(width);
                        });

                        table.Header(header =>
                        {
                            for (var i = 0; i < Headers.Length; i++)
                            {
                                var cell = header.Cell().Element(HeaderCell);
                                if (i >= 8 && i <= 9)
                                    cell = cell.AlignRight();
                                cell.Text(Headers[i]).Bold();
                            }
                        });

                        foreach (var row in rows)
                        {
                            table.Cell().Element(BodyCell).Text(row.Reference);
                            table.Cell().Element(BodyCell).Text(row.Customer);
                            table.Cell().Element(BodyCell).Text(row.Truck ?? string.Empty);
                            table.Cell().Element(BodyCell).Text(row.Driver ?? string.Empty);
                            table.Cell().Element(BodyCell).Text(FormatDate(row.PlannedStart));
                            table.Cell().Element(BodyCell).Text(FormatDate(row.ExpectedArrival));
                            table.Cell().Element(BodyCell).Text(FormatDate(row.StartedAt));
                            table.Cell().Element(BodyCell).Text(FormatDate(row.DeliveredAt));
                            table.Cell().Element(BodyCell).AlignRight().Text(row.DistanceKm.ToString("0.00"));
                            table.Cell().Element(BodyCell).AlignRight().Text(row.AlertCount.ToString());
                            table.Cell().Element(BodyCell).Text(row.Status.ToString());
                        }
                    });
                });

                page.Footer().AlignCenter().Text(text =>
                {
                    text.Span("Page ");
                    text.CurrentPageNumber();
                    text.Span(" of ");
                    text.TotalPages();
                });
            });
        }).GeneratePdf();

        return new ReportFileDto(
            content,
            "application/pdf",
            $"TripReport_{from:yyyyMMdd}_{to:yyyyMMdd}.pdf");
    }

    private static IContainer HeaderCell(IContainer container) =>
        container.Background(Colors.Grey.Lighten2).Padding(3);

    private static IContainer BodyCell(IContainer container) =>
        container.BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten1).Padding(3);

    private static string FormatDate(DateTime? value) =>
        value?.ToString(DateTimeFormat) ?? string.Empty;
}
