// 薄消费方适配层：复用 02_Foundry/shared-web-packages/packages/host-bridge
import { XhsBridge as BaseXhsBridge, createHostBridge } from '../../../shared-web-packages/packages/host-bridge/index.mjs';

export { createHostBridge };

export class XhsBridge extends BaseXhsBridge {
  constructor(namespace = 'office_rectify_v1', options = {}) {
    super(namespace, options);
  }
}
