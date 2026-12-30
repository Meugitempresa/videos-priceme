import { Composition } from "remotion";
import { DURACAO_REEL, ReelPriceMe } from "./edicao/ReelPriceMe";
import { DURACAO as DURACAO_REEL2 } from "./reel2/tempo";
import { ReelPriceMe2 } from "./reel2/ReelPriceMe2";
import { DURACAO as DURACAO_PHARMA, PharmaOnline } from "./pharma/PharmaOnline";
import { DURACAO_TUTORIAL, Tutorial } from "./tutorial/Tutorial";
import { DURACAO_TUTORIAL2, Tutorial2 } from "./tutorial2/Tutorial2";
import { DURACAO_INSTALACAO, Instalacao } from "./instalacao/Instalacao";
import { DURACAO_IPHONE, InstalacaoIphone } from "./instalacao-iphone/Iphone";
import { DURACAO_PHARMA_IPHONE, PharmaIphone } from "./pharma-iphone/PharmaIphone";
import { DURACAO_PHARMA_ANDROID, PharmaAndroid } from "./pharma-android/PharmaAndroid";
import { DURACAO_ESTADIO, Estadio } from "./estadio/Estadio";
import { DURACAO_RECEITA, Receita } from "./receita/Receita";
import { DURACAO_VO, Vo } from "./vo/Vo";
import { DURACAO_ORIGAMI, Origami } from "./origami/Origami";
import { DURACAO_TELA_APP, DURACAO_TELA_FORM, DURACAO_V1, TelaAppAvulsa, TelaFormularioAvulsa, Video1 } from "./lancamento/Video1";
import { DURACAO_V2, Video2 } from "./lancamento/Video2";
import { DURACAO_V3, Video3 } from "./lancamento/Video3";
import { DURACAO_V4, Video4 } from "./lancamento/Video4";
import { DURACAO_V5, Video5 } from "./lancamento/Video5";
import { TestePriceMe } from "./TestePriceMe";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ReelPriceMe"
        component={ReelPriceMe}
        durationInFrames={DURACAO_REEL}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ReelPriceMe2"
        component={ReelPriceMe2}
        durationInFrames={DURACAO_REEL2}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PharmaOnline"
        component={PharmaOnline}
        durationInFrames={DURACAO_PHARMA}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TutorialPharmaOnline"
        component={Tutorial}
        durationInFrames={DURACAO_TUTORIAL}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TutorialPharmaOnlineParte2"
        component={Tutorial2}
        durationInFrames={DURACAO_TUTORIAL2}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="InstalacaoPriceMe"
        component={Instalacao}
        durationInFrames={DURACAO_INSTALACAO}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="InstalacaoIphone"
        component={InstalacaoIphone}
        durationInFrames={DURACAO_IPHONE}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="InstalacaoPharmaIphone"
        component={PharmaIphone}
        durationInFrames={DURACAO_PHARMA_IPHONE}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="InstalacaoPharmaAndroid"
        component={PharmaAndroid}
        durationInFrames={DURACAO_PHARMA_ANDROID}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="EstadioPharmaOnline"
        component={Estadio}
        durationInFrames={DURACAO_ESTADIO}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ReceitaFala"
        component={Receita}
        durationInFrames={DURACAO_RECEITA}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="VoAgoraNao"
        component={Vo}
        durationInFrames={DURACAO_VO}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Origami"
        component={Origami}
        durationInFrames={DURACAO_ORIGAMI}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LancamentoVideo1"
        component={Video1}
        durationInFrames={DURACAO_V1}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TelaFormulario"
        component={TelaFormularioAvulsa}
        durationInFrames={DURACAO_TELA_FORM}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TelaApp"
        component={TelaAppAvulsa}
        durationInFrames={DURACAO_TELA_APP}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LancamentoVideo2"
        component={Video2}
        durationInFrames={DURACAO_V2}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LancamentoVideo3"
        component={Video3}
        durationInFrames={DURACAO_V3}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LancamentoVideo4"
        component={Video4}
        durationInFrames={DURACAO_V4}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LancamentoVideo5"
        component={Video5}
        durationInFrames={DURACAO_V5}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TestePriceMe"
        component={TestePriceMe}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
