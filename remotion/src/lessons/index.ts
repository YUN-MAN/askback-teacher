// One entry per lesson; the composition id must match the remotion/public/<id>/ folder.
import React from 'react';
import {Timing} from '../kit/timing';
import {V01} from './V01';
import {V11} from './V11';
import {V19} from './V19';

export const LESSONS: Record<string, React.FC<{timing: Timing}>> = {V01, V11, V19};
