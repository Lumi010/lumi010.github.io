import { experiment } from "./model.js";
onmessage = ({ data }) => postMessage(experiment(...data));
