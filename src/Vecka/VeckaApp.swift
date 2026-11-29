//
//  VeckaApp.swift
//  Vecka
//
//  Created by Islam Abouzied on 2026-11-29.
//

import SwiftUI
import Observation

/// Holds the current date and refreshes it once a minute so the week
/// number rolls over at the start of a new week without relaunching.
@Observable
final class WeekModel {
    var now = Date()

    private var timer: Timer?

    init() {
        timer = Timer.scheduledTimer(withTimeInterval: 60, repeats: true) { [weak self] _ in
            self?.now = Date()
        }
    }

    deinit {
        timer?.invalidate()
    }
}

@main
struct VeckaApp: App {
    @State private var model = WeekModel()

    var body: some Scene {
        MenuBarExtra {
            ContentView(currentDate: model.now)
        } label: {
            Text("Week \(WeekMath.weekNumber(for: model.now))")
        }
        .menuBarExtraStyle(.window)
    }
}
