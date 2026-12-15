import { ReactElement } from "react";
import { SiFirebase } from "react-icons/si";
import {
  TbBrandFirebase,
  TbBrandJavascript,
  TbBrandSass,
  TbBrandSpotify,
  TbBrandThreejs,
  TbBrandTypescript,
} from "react-icons/tb";
import { FaJava, FaKeyboard } from "react-icons/fa";
import { RiGeminiLine } from "react-icons/ri";
import { PiBracketsCurly, PiNumberOneFill } from "react-icons/pi";
import { LuDatabaseZap } from "react-icons/lu";

import LetterBoxedImgUrl from "../assets/images/letterboxed.png";
import MazePreviewImgUrl from "../assets/images/mazePreview.png";
import QubicTicTacToeImgUrl from "../assets/images/QubicTicTacToe.png";
import PacSimImgUrl from "../assets/images/pacSim.jpeg";
import MayflyImgUrl from "../assets/images/mayfly-minimal-black2.png";
import BombGameImgUrl from "../assets/images/bombGame.png";
import MarsCitiesImgUrl from "../assets/images/marsCities.png";
import AsciiImgUrl from "../assets/images/phant.png";
import { GiMountainClimbing, GiRose } from "react-icons/gi";
import { FaSackDollar } from "react-icons/fa6";
import { BiSolidBellRing } from "react-icons/bi";
import GhostSprite from "../components/GhostSprite";
import MazeCanvas from "../components/MazeCanvas";

export type ProjectCardProps = {
  title: string;
  description: string;
  technologies: ProjectTechnology[];
  imgUrl: string;
  destinationUrl: string;
  imageBorder?: boolean;
};

// this builds the BaseSimpleProject type from the ProjectCardProps type, omitting imgUrl and technologies
// it then joins technologies as an optional property
type BaseSimpleProject = Omit<ProjectCardProps, "imgUrl" | "technologies"> &
  Partial<Pick<ProjectCardProps, "technologies">>;

// this makes either imgUrl or icon required. You must have at least one
export type SimpleProject = BaseSimpleProject &
  (
    | { imgUrl: ProjectCardProps["imgUrl"]; icon?: ReactElement }
    | { imgUrl?: ProjectCardProps["imgUrl"]; icon: ReactElement }
  );

export function getShowCasedProjects(): ProjectCardProps[] {
  return [
    {
      title: "Prey Simulation",
      description:
        "A simple predator/prey environment was simulated using a turtle class and rudimentary AI. Originally implemented in Java, refreshed in JavaScript.",
      technologies: [getTech("Typescript"), getTech("Java")],
      destinationUrl: "/projects/predator-prey-simulator",
      imgUrl: PacSimImgUrl,
    },
    {
      title: "Mayfly",
      description:
        "Time sheet application custom built to manage hours reporting for a small business (my parents'). It is a React app that utilizes Firebase.",
      technologies: [
        getTech("Typescript"),
        getTech("Firestore"),
        getTech("Authentication"),
      ],
      destinationUrl: "https://github.com/asa-dillahunty/Mayfly",
      imgUrl: MayflyImgUrl,
    },
    {
      title: "Musical Jeopardy",
      description:
        "Jeopardy but instead of clues, songs play, and users guess the song's artist. Currently invite only.",
      technologies: [
        getTech("Typescript"),
        getTech("Sass"),
        getTech("Firestore"),
        getTech("Firebase Functions"),
        getTech("Firebase Realtime Database"),
        getTech("Spotify API"),
        getTech("Gemini Flash"),
      ],
      destinationUrl: "https://musical-jeopardy.firebaseapp.com/",
      imgUrl: "https://musical-jeopardy.firebaseapp.com/logoFull.png",
      imageBorder: false,
    },
    {
      title: "Letter Boxed Solver",
      description:
        "Solution finder for the New York Times game Letter Boxed. Currently in search of an official dictionary (or just a better one that doesn't contain 'words' like \"hdkf\").",
      technologies: [getTech("Javascript"), getTech("Firebase Functions")],
      destinationUrl: "https://letterboxed.asadillahunty.com/",
      imgUrl: LetterBoxedImgUrl,
    },
    {
      title: "Maze Algorithms",
      description:
        "Mazes were generated using Prim's algorithm and solved via recursive backtracking.",
      technologies: [getTech("Javascript"), getTech("Java")],
      destinationUrl:
        "https://asa-dillahunty.github.io/Maze-Generation-and-Solving/",
      imgUrl: MazePreviewImgUrl,
    },
    {
      title: "Qubic Tic Tac Toe",
      description:
        "3 Dimensional Tic Tac Toe with a simple 2D interface. Includes a point-based bot to play against.",
      technologies: [
        getTech("Javascript"),
        getTech("Firebase Realtime Database"),
        getTech("ThreeJS"),
      ],
      destinationUrl: "https://asa-dillahunty.github.io/QubicTicTacToe/",
      imgUrl: QubicTicTacToeImgUrl,
    },
  ];
}

export function getInProgressProjectList(): SimpleProject[] {
  return [
    {
      title: "Maze Generation and Solving",
      description:
        "Migration of the maze generation project listed on the home page",
      destinationUrl: "/in-progress/maze-generation/",
      icon: <MazeCanvas />,
    },
    {
      title: "Dead By Daylight Streak Helper",
      destinationUrl: "https://asa-dillahunty.github.io/dbd-streak-helper/",
      imgUrl: "https://deadbydaylight.wiki.gg/images/IconHelp_Sacrificed.png",
      description: "Tool to help track progress in DBD challenges",
    },
    {
      title: "Dungeon Generation",
      destinationUrl: "https://asa-dillahunty.github.io/Dungeon-Generation/",
      icon: <GhostSprite />,
      description: "Minigame with randomly generating puzzles",
    },
    {
      title: "Side Bet",
      destinationUrl: "/in-progress/sidebet/",
      icon: <FaSackDollar />,
      description:
        "Gambling on Polymarket makes social events more fun. Watch the Oscars and flex your prediction skills with fake money",
    },
    {
      title: "Subway Surfers and Markov Chains",
      destinationUrl: "/in-progress/subway-surfers-markov-chains",
      imgUrl:
        "https://subwaygames.io/cache/data/image/options/subway-surfers-games-faviconpng-m512x512.png",
      description: "Ever wonder the optimal way to be lazy in Subway Surfers?",
    },
    {
      title: "Drivel Generator",
      destinationUrl: "/in-progress/drivel/",
      icon: <FaKeyboard />,
      description:
        "Idle game where you exploit animals by using them to generate AI training sets",
    },
    {
      title: "Sudoku",
      destinationUrl: "/in-progress/sudoku/",
      icon: <PiNumberOneFill />,
      description: "VERY slowly building Sudoku in the HTML canvas",
    },
  ];
}

export function getArchivedProjectList(): SimpleProject[] {
  return [
    {
      title: "Jeopardy",
      destinationUrl: "/in-progress/jeopardy/",
      icon: <BiSolidBellRing />,
      description:
        "Simple, static Jeopardy board built for personal friend presentation",
    },
    {
      title: "Capture the Flag",
      description:
        "Simple AIs were created to play capture the flag on a 2D plane",
      destinationUrl: "/projects/capture-the-flag",
      imgUrl: BombGameImgUrl,
    },
    {
      title: "Olympic Fantasy Climbing Draft",
      destinationUrl: "climbing/",
      icon: <GiMountainClimbing />,
      description:
        "Draft climbers from the 2020 Olympic Slate to compete against your friends",
    },
    {
      title: "ASCII It!",
      description: "Image to ASCII art converter built for Crimson Hacks",
      destinationUrl: "/projects/ascii-art",
      imgUrl: AsciiImgUrl,
    },
    {
      title: "Path Finding",
      description:
        "Generated optimal routes to connect cities on a mountainous terrain map using Dijkstra's algorithm",
      destinationUrl: "/projects/mars-paths",
      imgUrl: MarsCitiesImgUrl,
    },
    {
      title: "Draft A Date",
      destinationUrl: "draftadate/",
      icon: <GiRose />,
      description: "Simple front-end only dating app built for Auburn Hacks",
    },
  ];
}

/*************************
 *  Project Technologies *
 *************************/

export type ProjectTechnology = {
  name: string;
  icon?: ReactElement;
};

export function getTech(techName: TechName): ProjectTechnology {
  const tech = technologyList.find((t) => t.name === techName);
  if (!tech) {
    throw new Error(`Technology "${techName}" not found`);
  }
  return tech;
}

export const technologyList = [
  { name: "Typescript", icon: <TbBrandTypescript /> },
  { name: "Javascript", icon: <TbBrandJavascript /> },
  { name: "Java", icon: <FaJava /> },
  { name: "Firebase", icon: <SiFirebase /> },
  { name: "Firestore", icon: <TbBrandFirebase /> },
  { name: "Firebase Functions", icon: <PiBracketsCurly /> },
  { name: "Firebase Realtime Database", icon: <LuDatabaseZap /> },
  { name: "ThreeJS", icon: <TbBrandThreejs /> },
  { name: "Authentication", icon: <SiFirebase /> },
  { name: "Spotify API", icon: <TbBrandSpotify /> },
  { name: "Gemini Flash", icon: <RiGeminiLine /> },
  { name: "Sass", icon: <TbBrandSass /> },
] as const satisfies readonly ProjectTechnology[];

export type TechName = (typeof technologyList)[number]["name"];
