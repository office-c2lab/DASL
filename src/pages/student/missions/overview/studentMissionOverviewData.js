import { missionDeliverables } from '../shared/missionDeliverables.js';

export function getMissionOverview(mission) {
  return {
    background: '',
    goals: [],
    instructions: [],
    ...mission.overview,
    deliverables: missionDeliverables,
  };
}
