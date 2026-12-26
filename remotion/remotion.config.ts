import os from "node:os";
import {Config} from '@remotion/cli/config';
Config.setVideoImageFormat('jpeg');
// at most 8, never more than the machine has (Remotion refuses to start otherwise)
Config.setConcurrency(Math.min(8, os.availableParallelism?.() ?? os.cpus().length));
