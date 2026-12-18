<?php
    session_start();
    if(session_id() != $_SESSION["id"]) {
        $_SESSION["id"] = "";
        header('location: index.php');
    }
?>