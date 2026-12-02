import { FfmpegCapabilities } from '@/ffmpeg/builder/capabilities/FfmpegCapabilities.js';
import { VideoFormats } from '@/ffmpeg/builder/constants.js';
import { PixelFormatYuv420P } from '@/ffmpeg/builder/format/PixelFormat.js';
import { VideoInputSource } from '@/ffmpeg/builder/input/VideoInputSource.js';
import { VideoStream } from '@/ffmpeg/builder/MediaStream.js';
import { FfmpegState } from '@/ffmpeg/builder/state/FfmpegState.js';
import { FrameState } from '@/ffmpeg/builder/state/FrameState.js';
import { FrameSize } from '@/ffmpeg/builder/types.js';
import { HttpStreamSource } from '@/stream/types.js';
import { SoftwarePipelineBuilder } from './SoftwarePipelineBuilder.ts';

function buildArgs(videoFormat: string, inputPixFmt: PixelFormatYuv420P | null) {
  const videoStream = VideoStream.create({
    index: 0,
    codec: VideoFormats.H264,
    profile: 'high10',
    pixelFormat: inputPixFmt,
    frameSize: FrameSize.create({ width: 1920, height: 1080 }),
    providedSampleAspectRatio: null,
    displayAspectRatio: '16:9',
  });
  const videoInput = new VideoInputSource(
    new HttpStreamSource('http://example.invalid/video.mkv'),
    [videoStream],
  );
  const desiredState = new FrameState({
    scaledSize: FrameSize.create({ width: 854, height: 480 }),
    paddedSize: FrameSize.create({ width: 854, height: 480 }),
    isAnamorphic: false,
    realtime: true,
    videoFormat,
    frameRate: 24,
    videoBitrate: 1200,
    pixelFormat: new PixelFormatYuv420P(),
  });
  const builder = new SoftwarePipelineBuilder(
    videoInput,
    null,
    null,
    null,
    null,
    new FfmpegCapabilities(new Set(), new Set(), new Set()),
  );
  const pipeline = builder.build(
    FfmpegState.create({ version: { versionString: '7.1', isUnknown: false } }),
    desiredState,
  );
  return pipeline.getCommandArgs();
}

describe('SoftwarePipelineBuilder.setPixelFormat', () => {
  test('always emits -pix_fmt yuv420p on software H.264 encode even when source metadata says yuv420p or is missing', () => {
    for (const srcFmt of [new PixelFormatYuv420P(), null]) {
      const args = buildArgs(VideoFormats.H264, srcFmt);
      const idx = args.indexOf('-pix_fmt');
      expect(idx).toBeGreaterThan(-1);
      expect(args[idx + 1]).toBe('yuv420p');
    }
  });

  test('does not emit -pix_fmt on stream copy', () => {
    const args = buildArgs(VideoFormats.Copy, new PixelFormatYuv420P());
    expect(args).not.toContain('-pix_fmt');
  });
});
