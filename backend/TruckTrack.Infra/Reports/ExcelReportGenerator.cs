using ClosedXML.Excel;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Reports;

public class ExcelReportGenerator : IReportFileGenerator
{
    private const string DateTimeFormat = "yyyy-mm-dd hh:mm";
    private const int HeaderRow = 3;
    private static readonly XLColor TitleTextColor = XLColor.FromHtml("#1F3A5F");
    private static readonly XLColor TitleFillColor = XLColor.FromHtml("#F2F4F7");

    private static readonly string[] Headers =
    [
        "Reference", "Customer", "Truck", "Driver",
        "Planned Start (UTC)", "Expected Arrival (UTC)", "Started At (UTC)", "Delivered At (UTC)",
        "Distance (km)", "Alerts", "Status"
    ];

    public ReportFormat Format => ReportFormat.Excel;

    public ReportFileDto Generate(List<TripReportRowDto> rows, DateOnly from, DateOnly to)
    {
        using var workbook = new XLWorkbook();
        var sheet = workbook.Worksheets.Add("Trips");

        var title = sheet.Range(1, 1, 1, Headers.Length).Merge();
        title.Value = "Trip Report";
        title.Style.Font.Bold = true;
        title.Style.Font.FontSize = 16;
        title.Style.Font.FontColor = TitleTextColor;
        title.Style.Fill.BackgroundColor = TitleFillColor;
        title.Style.Border.BottomBorder = XLBorderStyleValues.Thin;
        title.Style.Border.BottomBorderColor = XLColor.FromHtml("#C9D1DB");
        title.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
        title.Style.Alignment.Vertical = XLAlignmentVerticalValues.Center;
        sheet.Row(1).Height = 28;

        var subtitle = sheet.Range(2, 1, 2, Headers.Length).Merge();
        subtitle.Value = $"Period: {from:yyyy-MM-dd} to {to:yyyy-MM-dd}  |  Trips: {rows.Count}  |  Generated: {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC";
        subtitle.Style.Font.Italic = true;
        subtitle.Style.Font.FontColor = XLColor.Gray;
        subtitle.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        for (var col = 0; col < Headers.Length; col++)
            sheet.Cell(HeaderRow, col + 1).Value = Headers[col];

        var header = sheet.Range(HeaderRow, 1, HeaderRow, Headers.Length);
        header.Style.Font.Bold = true;
        header.Style.Fill.BackgroundColor = XLColor.LightGray;

        var rowNumber = HeaderRow + 1;
        foreach (var row in rows)
        {
            sheet.Cell(rowNumber, 1).Value = row.Reference;
            sheet.Cell(rowNumber, 2).Value = row.Customer;
            sheet.Cell(rowNumber, 3).Value = row.Truck ?? string.Empty;
            sheet.Cell(rowNumber, 4).Value = row.Driver ?? string.Empty;
            SetDate(sheet.Cell(rowNumber, 5), row.PlannedStart);
            SetDate(sheet.Cell(rowNumber, 6), row.ExpectedArrival);
            SetDate(sheet.Cell(rowNumber, 7), row.StartedAt);
            SetDate(sheet.Cell(rowNumber, 8), row.DeliveredAt);
            sheet.Cell(rowNumber, 9).Value = row.DistanceKm;
            sheet.Cell(rowNumber, 9).Style.NumberFormat.Format = "0.00";
            sheet.Cell(rowNumber, 10).Value = row.AlertCount;
            sheet.Cell(rowNumber, 11).Value = row.Status.ToString();
            rowNumber++;
        }

        if (rows.Count == 0)
            sheet.Cell(HeaderRow + 1, 1).Value = "No trips in this period.";
        else
            sheet.Range(HeaderRow, 1, rowNumber - 1, Headers.Length).SetAutoFilter();

        sheet.SheetView.FreezeRows(HeaderRow);
        sheet.Columns().AdjustToContents();

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);

        return new ReportFileDto(
            stream.ToArray(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            $"TripReport_{from:yyyyMMdd}_{to:yyyyMMdd}.xlsx");
    }

    private static void SetDate(IXLCell cell, DateTime? value)
    {
        if (value is null)
            return;

        cell.Value = value.Value;
        cell.Style.NumberFormat.Format = DateTimeFormat;
    }
}
