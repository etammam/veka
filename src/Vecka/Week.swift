//
//  Week.swift
//  Vecka
//
//  Created by Islam Abouzied on 2026-11-29.
//

import Foundation

/// ISO 8601 calendar: weeks start on Monday, and week 1 is the week
/// containing the first Thursday of the year.
let isoCalendar = Calendar(identifier: .iso8601)

/// One ISO week: its number (1...52/53) and its Monday-to-Sunday interval.
struct Week: Identifiable {
    let number: Int
    /// Starts on Monday at midnight; ends at the following Monday at midnight.
    let interval: DateInterval
    /// The calendar the week was generated with (carries the time zone).
    let calendar: Calendar

    init(number: Int, interval: DateInterval, calendar: Calendar = isoCalendar) {
        self.number = number
        self.interval = interval
        self.calendar = calendar
    }

    var id: Int { number }

    var start: Date { interval.start }

    /// The Sunday that closes the week.
    var endDay: Date {
        calendar.date(byAdding: .day, value: -1, to: interval.end)!
    }

    /// The seven days of the week, Monday through Sunday.
    var days: [Date] {
        (0..<7).map { calendar.date(byAdding: .day, value: $0, to: start)! }
    }
}

enum WeekMath {
    /// ISO 8601 week number for a date.
    static func weekNumber(for date: Date, in calendar: Calendar = isoCalendar) -> Int {
        calendar.component(.weekOfYear, from: date)
    }

    /// The ISO week-numbering year (e.g. Dec 31 can belong to the next year).
    static func isoYear(for date: Date, in calendar: Calendar = isoCalendar) -> Int {
        calendar.component(.yearForWeekOfYear, from: date)
    }

    /// Monday-to-Sunday interval containing the date.
    static func weekInterval(containing date: Date, in calendar: Calendar = isoCalendar) -> DateInterval {
        calendar.dateInterval(of: .weekOfYear, for: date)!
    }

    /// All weeks of an ISO week-numbering year, in order.
    /// Jan 4 is always in week 1 and Dec 28 is always in the last week.
    static func weeks(ofISOYear year: Int, in calendar: Calendar = isoCalendar) -> [Week] {
        let jan4 = calendar.date(from: DateComponents(year: year, month: 1, day: 4))!
        let dec28 = calendar.date(from: DateComponents(year: year, month: 12, day: 28))!

        let first = calendar.dateInterval(of: .weekOfYear, for: jan4)!
        let last = calendar.dateInterval(of: .weekOfYear, for: dec28)!

        var weeks: [Week] = []
        var number = 1
        var start = first.start
        while start < last.end {
            // Calendar arithmetic, not a fixed 7×24h, so weeks stay aligned
            // to Monday midnight across DST transitions.
            let end = calendar.date(byAdding: .day, value: 7, to: start)!
            weeks.append(Week(
                number: number,
                interval: DateInterval(start: start, end: end),
                calendar: calendar
            ))
            start = end
            number += 1
        }
        return weeks
    }
}
