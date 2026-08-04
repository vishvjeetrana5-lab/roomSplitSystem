import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stat-card">
      <div class="header">
        <div class="icon-box icon-box-md" [ngClass]="color">
          <i class="ti {{icon}}"></i>
        </div>
        <span class="trend" [ngClass]="trendDir">{{trend}}</span>
      </div>
      <div class="label">{{label}}</div>
      <div class="value" [style.color]="valueColor">{{formattedValue}}</div>
      <div class="sub">{{sub}}</div>
    </div>
  `
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: number = 0;
  @Input() sub = '';
  @Input() icon = 'ti-wallet';
  @Input() color: 'blue' | 'green' | 'red' | 'purple' = 'blue';
  @Input() trend = '';
  @Input() trendDir: 'up' | 'down' | '' = '';
  @Input() valueColor = '';

  get formattedValue(): string {
    return '₹' + this.value.toLocaleString('en-IN');
  }
}
