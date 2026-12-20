package expo.modules.togetherir

import android.content.Context
import android.hardware.ConsumerIrManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Thin bridge to Android's ConsumerIrManager so the JS layer can fire IR patterns
 * (alternating mark/space durations in microseconds) on phones with an IR blaster.
 */
class TogetherIrModule : Module() {
  private val manager: ConsumerIrManager?
    get() = appContext.reactContext?.getSystemService(Context.CONSUMER_IR_SERVICE) as? ConsumerIrManager

  override fun definition() = ModuleDefinition {
    Name("TogetherIr")

    Function("hasEmitter") {
      manager?.hasIrEmitter() ?: false
    }

    AsyncFunction("transmit") { frequency: Int, pattern: List<Int> ->
      val m = manager ?: throw IllegalStateException("No IR emitter")
      m.transmit(frequency, pattern.toIntArray())
    }
  }
}
