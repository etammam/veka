//
//  ContentView.swift
//  Vecka
//
//  Created by Islam Abouzied on 2026-11-29.
//

import SwiftUI

struct ContentView: View {
    let currentDate: Date

    @State private var displayedYear = WeekMath.isoYear(for: Date())
    @State private var scrollPosition: Int?

    private var currentWeekNumber: Int { WeekMath.weekNumber(for: currentDate) }
    private var currentISOYear: Int { WeekMath.isoYear(for: currentDate) }
    private var currentWeekInterval: DateInterval { WeekMath.weekInterval(containing: currentDate) }
    private var currentWeekEnd: Date {
        isoCalendar.date(byAdding: .day, value: -1, to: currentWeekInterval.end)!
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            header
            Divider()
            weekCalendar
            Divider()
            footer
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 14)
        .frame(width: 300)
        .onChange(of: currentISOYear) { oldYear, newYear in
            // If the app stays open across New Year, follow the rollover
            // unless the user was browsing a different year.
            if displayedYear == oldYear {
                displayedYear = newYear
                scrollToDefaultWeek()
            }
        }
    }

    // MARK: - Current week summary

    private var header: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 0) {
                Text("WEEK")
                    .font(.system(size: 9, weight: .semibold))
                    .tracking(1.4)
                    .foregroundStyle(.secondary)
                Text("\(currentWeekNumber)")
                    .font(.system(size: 36, weight: .bold, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(Color.accentColor)
                    .contentTransition(.numericText())
            }

            Spacer(minLength: 0)

            VStack(alignment: .leading, spacing: 5) {
                dateRangeRow("Starts", currentWeekInterval.start)
                dateRangeRow("Ends", currentWeekEnd)
            }
        }
    }

    private func dateRangeRow(_ label: String, _ date: Date) -> some View {
        HStack(spacing: 8) {
            Text(label)
                .font(.caption)
                .foregroundStyle(.secondary)
                .frame(width: 34, alignment: .leading)
            Text(dayText(date))
                .font(.callout.weight(.medium))
                .monospacedDigit()
        }
    }

    // MARK: - Year organized by weeks

    private var weekCalendar: some View {
        VStack(spacing: 4) {
            yearNavigation
            weekdayHeader
            ScrollView {
                VStack(spacing: 2) {
                    ForEach(WeekMath.weeks(ofISOYear: displayedYear)) { week in
                        WeekRow(
                            week: week,
                            today: currentDate,
                            isCurrentWeek: displayedYear == currentISOYear && week.number == currentWeekNumber,
                            displayedYear: displayedYear
                        )
                        .id(week.number)
                    }
                }
                .padding(.vertical, 3)
            }
            .frame(height: 256)
            .scrollIndicators(.hidden)
            .scrollPosition(id: $scrollPosition, anchor: .center)
            .onAppear { scrollToDefaultWeek() }
            .onChange(of: displayedYear) { _, newYear in
                withAnimation(.snappy) {
                    scrollPosition = (newYear == currentISOYear) ? currentWeekNumber : 1
                }
            }
        }
    }

    private var yearNavigation: some View {
        HStack(spacing: 0) {
            yearButton(systemName: "chevron.left", help: "Previous year") {
                withAnimation(.snappy) { displayedYear -= 1 }
            }

            Spacer()

            Button {
                withAnimation(.snappy) {
                    displayedYear = currentISOYear
                    scrollPosition = currentWeekNumber
                }
            } label: {
                Text(displayedYear, format: .number.grouping(.never))
                    .font(.system(.subheadline, design: .rounded).weight(.semibold))
                    .monospacedDigit()
                    .foregroundStyle(displayedYear == currentISOYear ? Color.primary : Color.secondary)
                    .contentTransition(.numericText())
                    .frame(minWidth: 56)
            }
            .buttonStyle(.plain)
            .help("Jump to the current week")

            Spacer()

            yearButton(systemName: "chevron.right", help: "Next year") {
                withAnimation(.snappy) { displayedYear += 1 }
            }
        }
    }

    private func yearButton(systemName: String, help: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: systemName)
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(.secondary)
                .frame(width: 24, height: 22)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help(help)
    }

    private var weekdayHeader: some View {
        HStack(spacing: 2) {
            Color.clear.frame(width: 40)
            ForEach(Array(Self.weekdayLetters.enumerated()), id: \.offset) { _, letter in
                Text(letter)
                    .font(.system(size: 9, weight: .semibold))
                    .tracking(0.6)
                    .foregroundStyle(.tertiary)
                    .frame(width: 30, height: 14)
            }
        }
    }

    private static let weekdayLetters = ["M", "T", "W", "T", "F", "S", "S"]

    // MARK: - Footer

    private var footer: some View {
        HStack {
            Text("ISO 8601")
                .font(.system(size: 9, weight: .medium))
                .tracking(0.6)
                .foregroundStyle(.tertiary)

            Spacer()

            Button("Quit") {
                NSApplication.shared.terminate(nil)
            }
            .buttonStyle(.plain)
            .font(.callout)
            .foregroundStyle(.secondary)
            .keyboardShortcut("q")
        }
    }

    // MARK: - Helpers

    private func scrollToDefaultWeek() {
        withAnimation(.snappy) {
            scrollPosition = (displayedYear == currentISOYear) ? currentWeekNumber : 1
        }
    }

    /// "Mon, Nov 23", with the year appended when the day falls in a different year.
    private func dayText(_ date: Date) -> String {
        var style = Date.FormatStyle()
            .weekday(.abbreviated)
            .month(.abbreviated)
            .day()
        if isoCalendar.component(.year, from: date) != isoCalendar.component(.year, from: currentDate) {
            style = style.year()
        }
        return date.formatted(style)
    }
}

// MARK: - Week row

struct WeekRow: View {
    let week: Week
    let today: Date
    let isCurrentWeek: Bool
    let displayedYear: Int

    var body: some View {
        HStack(spacing: 2) {
            Text("W\(week.number)")
                .font(.system(size: 10, weight: .semibold, design: .rounded))
                .monospacedDigit()
                .foregroundStyle(isCurrentWeek ? Color.accentColor : Color.secondary)
                .frame(width: 36, alignment: .trailing)
                .padding(.trailing, 4)

            ForEach(week.days, id: \.self) { day in
                DayCell(
                    date: day,
                    isToday: isoCalendar.isDate(day, inSameDayAs: today),
                    isDimmed: isoCalendar.component(.year, from: day) != displayedYear
                )
            }
        }
        .background {
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill(isCurrentWeek ? Color.accentColor.opacity(0.13) : .clear)
        }
    }
}

// MARK: - Day cell

struct DayCell: View {
    let date: Date
    let isToday: Bool
    let isDimmed: Bool

    private var isWeekend: Bool {
        let weekday = isoCalendar.component(.weekday, from: date)
        return weekday == 1 || weekday == 7
    }

    var body: some View {
        Text(isoCalendar.component(.day, from: date), format: .number)
            .font(.system(size: 11, weight: isToday ? .semibold : .regular, design: .rounded))
            .monospacedDigit()
            .foregroundStyle(foreground)
            .frame(width: 30, height: 24)
            .background {
                if isToday {
                    Circle()
                        .fill(Color.accentColor)
                        .frame(width: 21, height: 21)
                }
            }
    }

    private var foreground: Color {
        if isToday { return .white }
        if isDimmed { return .secondary.opacity(0.45) }
        return isWeekend ? .secondary : .primary
    }
}

#Preview {
    ContentView(currentDate: Date())
}
