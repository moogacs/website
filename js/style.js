$(function(){
	// "Last login" uses the visitor's locale and timezone (browser default)
	var now = new Date();
	var options = {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
		second: '2-digit'
	};
	var formattedDate = now.toLocaleString(undefined, options);
	$("#now").text(formattedDate);
	
	// Set current year in copyright
	$("#current-year").text(new Date().getFullYear());
	
	//$("#now").append(Date.now());
	$(".minmize").click(function(){
		if($(".intro-text").hasClass("minimzed")){
			$(".intro-text").slideDown();
			$(".intro-text").removeClass("minimzed");
		}else {
			$(".intro-text").addClass("minimzed");
			$(".intro-text").slideUp();

		}

	})

	$('.cls').click(function(){
		$(".intro-text").css("display", "none");
	})
	$(".fullscreen").click(function(){
		$(".intro-text").css("display", ""); // fall back to the stylesheet (flex layout)
	})
	
	// The terminal animation lives in js/terminal.js
});
