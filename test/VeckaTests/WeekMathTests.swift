//
//  WeekMathTests.swift
//  VeckaTests
//
//  Created by Islam Abouzied on 2026-11-29.
//

import Foundation
import Testing
@testable import Vecka

// MARK: - Fixtures

/// A fixed UTC calendar keeps expectations independent of the machine's time zone.
private func utcCalendar() -> Calendar {
    var calendar = Calendar(identifier: .iso8601)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    return calendar
}

/// A DST-observing calendar for transition edge cases.
private func newYorkCalendar() -> Calendar {
    var calendar = Calendar(identifier: .iso8601)
    calendar.timeZone = TimeZone(identifier: "America/New_York")!
    return calendar
}

private func date(
    _ year: Int, _ month: Int, _ day: Int,
    hour: Int = 0, in calendar: Calendar
) -> Date {
    calendar.date(from: DateComponents(year: year, month: month, day: day, hour: hour))!
}

// MARK: - Week numbers and ISO years

@Suite("ISO week numbering")
struct WeekNumberTests {
    @Test(arguments: [
        // (year, month, day, expected week, expected ISO year)
        (2026, 11, 29, 48, 2026), // today
        (2026, 1, 1, 1, 2026),    // Jan 1 can be week 1 without a Thursday start
        (2025, 12, 29, 1, 2026),  // week 1 of 2026 starts in December 2025
        (2026, 12, 31, 53, 2026), // 2026 is a 53-week ISO year
        (2027, 1, 3, 53, 2026),   // last day of 2026's week 53
        (2027, 1, 4, 1, 2027),    // first day of 2027's week 1
        (2025, 1, 1, 1, 2025),    // 2025's week 1 starts in December 2024
        (2024, 12, 30, 1, 2025),
        (2020, 12, 31, 53, 2020), // 2020 is a 53-week ISO year
        (2021, 1, 1, 53, 2020),
        (2024, 2, 29, 9, 2024),   // leap day
    ])
    func weekNumberAndISOYear(
        year: Int, month: Int, day: Int,
        expectedWeek: Int, expectedISOYear: Int
    ) {
        let calendar = utcCalendar()
        let subject = date(year, month, day, in: calendar)

        #expect(WeekMath.weekNumber(for: subject, in: calendar) == expectedWeek)
        #expect(WeekMath.isoYear(for: subject, in: calendar) == expectedISOYear)
    }

    @Test func sundayNightBelongsToTheSameWeekAsMondayMorning() {
        let calendar = utcCalendar()
        let lateSunday = date(2026, 11, 29, hour: 23, in: calendar)
        let mondayMidnight = date(2026, 11, 30, in: calendar)

        #expect(WeekMath.weekNumber(for: lateSunday, in: calendar) == 48)
        #expect(WeekMath.weekNumber(for: mondayMidnight, in: calendar) == 49)
    }

    /// The UI calls these without passing a calendar; cover that default path.
    @Test func defaultCalendarPathIsConsistent() {
        let now = Date()
        let week = WeekMath.weeks(ofISOYear: WeekMath.isoYear(for: now))
            .first { $0.interval.contains(now) }

        #expect(week != nil)
        #expect(week?.number == WeekMath.weekNumber(for: now))
        #expect(week?.days.count == 7)
    }
}

// MARK: - Week intervals

@Suite("Week intervals")
struct WeekIntervalTests {
    @Test(arguments: [
        (2026, 11, 23),
        (2026, 3, 2),
        (2026, 10, 26),
        (2024, 12, 30),
        (2027, 1, 4),
    ])
    func intervalRunsFromMondayMidnightToMondayMidnight(year: Int, month: Int, day: Int) {
        let calendar = utcCalendar()
        let subject = date(year, month, day, hour: 12, in: calendar)
        let interval = WeekMath.weekInterval(containing: subject, in: calendar)

        #expect(calendar.component(.weekday, from: interval.start) == 2) // Monday
        #expect(calendar.component(.hour, from: interval.start) == 0)
        #expect(calendar.component(.minute, from: interval.start) == 0)
        #expect(interval.end == calendar.date(byAdding: .day, value: 7, to: interval.start))
        #expect(interval.contains(subject))
    }

    @Test func intervalStaysAlignedAcrossDaylightSavingTransitions() {
        let calendar = newYorkCalendar()
        let weeks = WeekMath.weeks(ofISOYear: 2026, in: calendar)

        // Spring forward on Sunday, March 8, 2026: the week is 167 hours long.
        let springWeek = weeks.first { $0.start == date(2026, 3, 2, in: calendar) }!
        #expect(springWeek.interval.duration == 167 * 3600)
        #expect(calendar.component(.hour, from: springWeek.interval.end) == 0)
        #expect(calendar.component(.weekday, from: springWeek.interval.end) == 2)
        #expect(calendar.component(.day, from: springWeek.endDay) == 8)
        #expect(springWeek.interval == WeekMath.weekInterval(
            containing: date(2026, 3, 8, hour: 12, in: calendar), in: calendar
        ))

        // Fall back on Sunday, November 1, 2026: the week is 169 hours long.
        let fallWeek = weeks.first { $0.start == date(2026, 10, 26, in: calendar) }!
        #expect(fallWeek.interval.duration == 169 * 3600)
        #expect(calendar.component(.hour, from: fallWeek.interval.end) == 0)
        #expect(calendar.component(.day, from: fallWeek.endDay) == 1)
    }
}

// MARK: - Weeks of a year

@Suite("Weeks of an ISO year")
struct WeeksOfYearTests {
    @Test(arguments: [
        (2019, 52),
        (2020, 53),
        (2021, 52),
        (2024, 52),
        (2025, 52),
        (2026, 53),
        (2027, 52),
        (2032, 53),
    ])
    func yearHasExpectedWeekCount(_ year: Int, expectedCount: Int) {
        let weeks = WeekMath.weeks(ofISOYear: year, in: utcCalendar())
        #expect(weeks.count == expectedCount)
    }

    @Test func weeksAreNumberedContiguousAndMondayToSunday() {
        let calendar = utcCalendar()
        let weeks = WeekMath.weeks(ofISOYear: 2026, in: calendar)

        #expect(weeks.map(\.number) == Array(1...weeks.count))

        for (index, week) in weeks.enumerated() {
            #expect(week.id == week.number)
            #expect(calendar.component(.weekday, from: week.start) == 2)   // Monday
            #expect(calendar.component(.hour, from: week.start) == 0)
            #expect(week.days.count == 7)
            #expect(week.days.first == week.start)
            #expect(week.endDay == week.days.last)
            #expect(calendar.component(.weekday, from: week.endDay) == 1)  // Sunday

            if index + 1 < weeks.count {
                #expect(week.interval.end == weeks[index + 1].start)
            }
        }

        // ISO 8601 anchors: week 1 always contains Jan 4, the last week Dec 28.
        #expect(weeks.first!.interval.contains(date(2026, 1, 4, in: calendar)))
        #expect(weeks.last!.interval.contains(date(2026, 12, 28, in: calendar)))
    }

    @Test(arguments: [2019, 2020, 2024, 2025, 2026, 2027, 2032])
    func everyDayOfTheISOYearBelongsToExactlyOneGeneratedWeek(_ year: Int) {
        let calendar = utcCalendar()
        let weeks = WeekMath.weeks(ofISOYear: year, in: calendar)

        var day = weeks.first!.start
        let end = weeks.last!.interval.end
        var checked = 0

        while day < end {
            let noon = day.addingTimeInterval(12 * 3600)
            let matches = weeks.filter { $0.interval.start <= noon && noon < $0.interval.end }

            #expect(matches.count == 1, "\(calendar.dateComponents([.year, .month, .day], from: noon))")
            if let week = matches.first {
                #expect(week.number == WeekMath.weekNumber(for: noon, in: calendar))
                #expect(WeekMath.isoYear(for: noon, in: calendar) == year)
            }

            checked += 1
            day = calendar.date(byAdding: .day, value: 1, to: day)!
        }

        #expect(checked == weeks.count * 7)
    }
}
