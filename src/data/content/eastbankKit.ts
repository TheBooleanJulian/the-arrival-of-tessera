import { AssetKitSchema, type AssetKit } from '@/data/schemas/assetKit';
import { parseContent } from '@/data/schemas/common';

/** Pilot kit that proves the asset pipeline. Placeholder geometry, not final art, and not in any scene yet. */
const raw: unknown = {
  id: 'eastbank-pilot-kit',
  districtId: 'eastbank',
  status: 'placeholder',
  source: 'tools/build-eastbank-kit.mjs',
  modules: [
    {
      id: 'eastbank-facade-bay',
      status: 'placeholder',
      label: 'Upper-storey facade bay with one window',
      file: 'assets/models/eastbank/facade-bay.glb',
      pivot: 'base-centre',
      bounds: [4, 3.2, 0.6],
      collisionBoxes: 1,
    },
    {
      id: 'eastbank-shopfront',
      status: 'placeholder',
      label: 'Ground-floor shopfront with a blank sign and a door',
      file: 'assets/models/eastbank/shopfront.glb',
      pivot: 'base-centre',
      bounds: [4, 3.6, 0.6],
      collisionBoxes: 1,
      interactiveNodes: ['interactive_door'],
    },
    {
      id: 'eastbank-stair-run',
      status: 'placeholder',
      label: 'Half-storey stair run with handrails',
      file: 'assets/models/eastbank/stair-run.glb',
      pivot: 'base-centre',
      bounds: [1.5, 2.7, 2.8],
      collisionBoxes: 10,
    },
    {
      id: 'eastbank-bollard',
      status: 'placeholder',
      label: 'Pavement bollard',
      file: 'assets/models/eastbank/bollard.glb',
      pivot: 'base-centre',
      bounds: [0.2, 0.9, 0.2],
      collisionBoxes: 1,
    },
    {
      id: 'eastbank-awning',
      status: 'placeholder',
      label: 'Sloped awning for one shopfront bay',
      file: 'assets/models/eastbank/awning.glb',
      pivot: 'back-bottom-centre',
      bounds: [4, 0.5, 1.2],
      collisionBoxes: 1,
    },
  ],
};

export const EASTBANK_KIT: AssetKit = parseContent(AssetKitSchema, raw, 'Eastbank pilot kit');
