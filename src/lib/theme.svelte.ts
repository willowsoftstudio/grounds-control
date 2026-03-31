import { browser } from '$app/environment';

class ThemeState {
  // Site UI Theme (classic, coffeehouse)
  site = $state(browser ? localStorage.getItem('grounds-site-theme') || 'classic' : 'classic');
  
  // Employee Sprite/Room Theme (classic, minion, jurassic, coffeehouse)
  employee = $state(browser ? localStorage.getItem('grounds-employee-theme') || 'classic' : 'classic');

  setSiteTheme(theme: string) {
    this.site = theme;
    if (browser) {
      localStorage.setItem('grounds-site-theme', theme);
    }
  }

  setEmployeeTheme(theme: string) {
    this.employee = theme;
    if (browser) {
      localStorage.setItem('grounds-employee-theme', theme);
    }
  }
}

export const themeState = new ThemeState();
