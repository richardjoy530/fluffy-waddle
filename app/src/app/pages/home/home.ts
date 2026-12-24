import { Component } from '@angular/core';
import { handleCopyClick } from '../copy';
import { Plans } from '../../layout/plans/plans';
import { LINKS } from '../../links';
import { Mark } from '../../layout/mark/mark';
import { Snowfall } from '../../layout/snowfall/snowfall';

@Component({
  selector: 'app-home',
  imports: [Plans, Mark, Snowfall],
  templateUrl: './home.html',
  host: { '(click)': 'onClick($event)' },
})
export class Home {
  protected readonly links = LINKS;

  protected onClick(event: MouseEvent): void {
    handleCopyClick(event);
  }
}
